-- ============================================================
-- MSTARI DATABASE SCHEMA v1.0
-- Pathways Edu-Tech Group
-- KICD CBC 2026 Aligned
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM (
  'student',
  'university_student',
  'parent',
  'teacher',
  'admin',
  'super_admin'
);

CREATE TYPE verification_status AS ENUM (
  'pending',
  'verified',
  'suspended',
  'rejected'
);

CREATE TYPE curriculum_level AS ENUM (
  'PP1', 'PP2',
  'G1', 'G2', 'G3', 'G4', 'G5', 'G6',
  'G7', 'G8', 'G9',
  'G10', 'G11', 'G12',
  'UNI_Y1', 'UNI_Y2', 'UNI_Y3', 'UNI_Y4'
);

CREATE TYPE school_tier AS ENUM (
  'early_years',   -- PP1-PP2
  'primary',       -- G1-G6
  'junior',        -- G7-G9
  'senior',        -- G10-G12
  'university'
);

CREATE TYPE pathway AS ENUM (
  'STEM',
  'SOCIAL_SCIENCES',
  'ARTS_AND_SPORTS_SCIENCE'
);

CREATE TYPE assessment_type AS ENUM (
  'FORMATIVE',
  'SUMMATIVE',
  'DIAGNOSTIC',
  'CAT',
  'END_TERM',
  'VIRTUAL_TEST',
  'ASSIGNMENT'
);

CREATE TYPE unit_type AS ENUM (
  'COMMON',
  'CORE',
  'ELECTIVE'
);

CREATE TYPE subscription_tier AS ENUM (
  'free',
  'standard',
  'premium'
);

CREATE TYPE subscription_status AS ENUM (
  'active',
  'expired',
  'cancelled',
  'trial'
);

CREATE TYPE notification_type AS ENUM (
  'result_uploaded',
  'assignment_posted',
  'result_dropped',
  'subscription_expiry',
  'login_alert',
  'otp',
  'announcement'
);

CREATE TYPE job_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed'
);

-- ============================================================
-- CORE TABLES
-- ============================================================

-- Users (base table, maps to Supabase Auth)
CREATE TABLE users (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id             UUID UNIQUE, -- Supabase Auth UID
  role                user_role NOT NULL,
  first_name          VARCHAR(100) NOT NULL,
  last_name           VARCHAR(100) NOT NULL,
  email               VARCHAR(255) UNIQUE,
  phone               VARCHAR(20) UNIQUE, -- +2547XXXXXXXX format
  national_id_hash    TEXT, -- pgcrypto encrypted National ID (parents)
  avatar_url          TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  is_active           BOOLEAN NOT NULL DEFAULT true,
  last_seen_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at          TIMESTAMPTZ
);

-- Students (extends users for K-G12)
CREATE TABLE students (
  id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  nemis_number    VARCHAR(20) UNIQUE, -- National Education Management Information System
  school_id       UUID, -- FK added after schools table
  grade_level     curriculum_level NOT NULL,
  tier            school_tier NOT NULL,
  pathway         pathway, -- Only for G10-G12
  class_stream    VARCHAR(20), -- e.g. "4A", "North"
  admission_year  SMALLINT NOT NULL,
  login_pin_hash  TEXT NOT NULL, -- 4-digit PIN for K-G12 students
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- University Students (extends users)
CREATE TABLE university_students (
  id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  student_number  VARCHAR(30) UNIQUE NOT NULL,
  institution_id  UUID, -- FK to institutions
  programme_id    UUID, -- FK to programmes
  year_of_study   SMALLINT NOT NULL CHECK (year_of_study BETWEEN 1 AND 6),
  semester        SMALLINT NOT NULL CHECK (semester BETWEEN 1 AND 2),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Parents / Guardians
CREATE TABLE parents (
  id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  subscription_tier subscription_tier NOT NULL DEFAULT 'free',
  subscription_status subscription_status NOT NULL DEFAULT 'trial',
  subscription_expires_at TIMESTAMPTZ,
  mpesa_phone     VARCHAR(20), -- Safaricom number for payments
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Parent-Student Links (verified relationship)
CREATE TABLE parent_student_links (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id       UUID NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  relationship    VARCHAR(50) DEFAULT 'parent', -- parent, guardian, sibling
  is_primary      BOOLEAN DEFAULT true,
  verified_at     TIMESTAMPTZ, -- set on SMS OTP confirmation
  otp_hash        TEXT, -- hashed OTP pending verification
  otp_expires_at  TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(parent_id, student_id)
);

-- Teachers
CREATE TABLE teachers (
  id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  staff_number    VARCHAR(30) UNIQUE,
  school_id       UUID, -- FK to schools
  tsc_number      VARCHAR(20) UNIQUE, -- Teachers Service Commission number
  specialization  TEXT[],  -- array of subject codes
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INSTITUTIONS
-- ============================================================

CREATE TABLE schools (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(255) NOT NULL,
  nemis_code      VARCHAR(20) UNIQUE,
  type            VARCHAR(50), -- primary, secondary, mixed
  county          VARCHAR(100) NOT NULL,
  sub_county      VARCHAR(100),
  ward            VARCHAR(100),
  email           VARCHAR(255),
  phone           VARCHAR(20),
  principal_name  VARCHAR(200),
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE universities (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(255) NOT NULL,
  short_name      VARCHAR(50),
  county          VARCHAR(100),
  website         VARCHAR(255),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add FK references now that schools table exists
ALTER TABLE students ADD CONSTRAINT fk_student_school
  FOREIGN KEY (school_id) REFERENCES schools(id);
ALTER TABLE teachers ADD CONSTRAINT fk_teacher_school
  FOREIGN KEY (school_id) REFERENCES schools(id);

-- Teacher-Class assignments
CREATE TABLE teacher_classes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id      UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  school_id       UUID NOT NULL REFERENCES schools(id),
  grade_level     curriculum_level NOT NULL,
  class_stream    VARCHAR(20),
  subject_code    VARCHAR(30) NOT NULL,
  academic_year   SMALLINT NOT NULL,
  term            SMALLINT NOT NULL CHECK (term BETWEEN 1 AND 3),
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(teacher_id, grade_level, class_stream, subject_code, academic_year, term)
);

-- ============================================================
-- CURRICULUM HIERARCHY (KICD 2026 Aligned)
-- ============================================================

-- Curriculum Levels Config
CREATE TABLE curriculum_configs (
  level           curriculum_level PRIMARY KEY,
  tier            school_tier NOT NULL,
  display_name    VARCHAR(50) NOT NULL, -- "Pre-Primary 1", "Grade 5", etc.
  age_range       VARCHAR(20), -- "4-5 years"
  has_pathway     BOOLEAN DEFAULT false,
  is_active       BOOLEAN DEFAULT true
);

-- Learning Areas (PP1-PP2 KICD Term)
CREATE TABLE learning_areas (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(20) UNIQUE NOT NULL,
  name            VARCHAR(200) NOT NULL, -- "Mathematical Activities"
  level           curriculum_level NOT NULL CHECK (level IN ('PP1', 'PP2')),
  description     TEXT,
  icon_name       VARCHAR(50),
  color_hex       VARCHAR(7),
  display_order   SMALLINT DEFAULT 0,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Subjects (G1-G12 KICD Term)
CREATE TABLE subjects (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(20) UNIQUE NOT NULL, -- "MATH_G5", "ENG_G10_STEM"
  name            VARCHAR(200) NOT NULL,
  short_name      VARCHAR(50),
  level           curriculum_level NOT NULL,
  pathway         pathway, -- NULL for G1-G9
  is_compulsory   BOOLEAN DEFAULT true,
  description     TEXT,
  icon_name       VARCHAR(50),
  color_hex       VARCHAR(7),
  display_order   SMALLINT DEFAULT 0,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Strands (KICD term for topics in G1-G12)
CREATE TABLE strands (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name            VARCHAR(200) NOT NULL,
  display_order   SMALLINT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sub-strands (KICD term for sub-topics)
CREATE TABLE sub_strands (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  strand_id       UUID NOT NULL REFERENCES strands(id) ON DELETE CASCADE,
  name            VARCHAR(200) NOT NULL,
  learning_outcomes TEXT[], -- array of KICD-defined outcomes
  display_order   SMALLINT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Learning Area Activities (PP1-PP2 equivalents of sub-strands)
CREATE TABLE learning_activities (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learning_area_id UUID NOT NULL REFERENCES learning_areas(id) ON DELETE CASCADE,
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  activity_type   VARCHAR(50), -- 'animation', 'game', 'tracing', 'audio'
  content_url     TEXT, -- Cloudflare Stream URL or Storage path
  lottie_url      TEXT, -- Lottie animation JSON URL
  audio_en_url    TEXT,
  audio_sw_url    TEXT, -- Kiswahili audio
  duration_seconds INT,
  display_order   SMALLINT DEFAULT 0,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- UNIVERSITY CURRICULUM
-- ============================================================

CREATE TABLE programmes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(30) UNIQUE NOT NULL, -- "BCOM", "BCS", "MBChB"
  name            VARCHAR(255) NOT NULL, -- "Bachelor of Commerce"
  short_name      VARCHAR(100),
  faculty         VARCHAR(200),
  duration_years  SMALLINT NOT NULL DEFAULT 4,
  total_credits   SMALLINT,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE university_units (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            VARCHAR(30) UNIQUE NOT NULL, -- "COM101", "ACC201"
  name            VARCHAR(255) NOT NULL,
  type            unit_type NOT NULL,
  credits         SMALLINT NOT NULL DEFAULT 3,
  year_of_study   SMALLINT NOT NULL CHECK (year_of_study BETWEEN 1 AND 4),
  semester        SMALLINT NOT NULL CHECK (semester BETWEEN 1 AND 2),
  description     TEXT,
  prerequisite_unit_ids UUID[],
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Programme-Unit mapping (which units belong to which programme)
CREATE TABLE programme_units (
  programme_id    UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
  unit_id         UUID NOT NULL REFERENCES university_units(id) ON DELETE CASCADE,
  is_compulsory   BOOLEAN DEFAULT true,
  PRIMARY KEY (programme_id, unit_id)
);

ALTER TABLE university_students ADD CONSTRAINT fk_us_programme
  FOREIGN KEY (programme_id) REFERENCES programmes(id);

-- ============================================================
-- CONTENT & RESOURCES
-- ============================================================

CREATE TABLE content_resources (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           VARCHAR(255) NOT NULL,
  description     TEXT,
  resource_type   VARCHAR(50) NOT NULL, -- 'notes', 'video', 'past_paper', 'ebook'
  file_url        TEXT,
  thumbnail_url   TEXT,
  subject_id      UUID REFERENCES subjects(id),
  strand_id       UUID REFERENCES strands(id),
  sub_strand_id   UUID REFERENCES sub_strands(id),
  university_unit_id UUID REFERENCES university_units(id),
  uploaded_by     UUID REFERENCES users(id),
  is_premium      BOOLEAN DEFAULT false,
  file_size_bytes BIGINT,
  duration_seconds INT, -- for videos
  download_count  INT DEFAULT 0,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ASSESSMENTS & RESULTS
-- ============================================================

CREATE TABLE assessments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           VARCHAR(255) NOT NULL,
  type            assessment_type NOT NULL,
  subject_id      UUID REFERENCES subjects(id),
  learning_area_id UUID REFERENCES learning_areas(id),
  university_unit_id UUID REFERENCES university_units(id),
  grade_level     curriculum_level NOT NULL,
  class_stream    VARCHAR(20),
  school_id       UUID REFERENCES schools(id),
  teacher_id      UUID REFERENCES teachers(id),
  academic_year   SMALLINT NOT NULL,
  term            SMALLINT CHECK (term BETWEEN 1 AND 3),
  max_score       NUMERIC(6,2) NOT NULL DEFAULT 100,
  weight_percent  NUMERIC(5,2) DEFAULT 100, -- weighting in final grade
  due_date        DATE,
  instructions    TEXT,
  is_published    BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Assessment Results (one row per student per assessment)
CREATE TABLE assessment_results (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id   UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  score           NUMERIC(6,2),
  max_score       NUMERIC(6,2) NOT NULL,
  percentage      NUMERIC(5,2) GENERATED ALWAYS AS
                    (CASE WHEN max_score > 0 THEN (score / max_score * 100) ELSE 0 END) STORED,
  grade_letter    VARCHAR(3), -- A, B+, B, C+... auto-computed via trigger
  rubric_scores   JSONB, -- {"strand_id": score, ...} for CBC competency rubrics
  teacher_comment TEXT,
  uploaded_by     UUID REFERENCES users(id), -- teacher who entered it
  upload_job_id   UUID, -- links to bulk_upload_jobs
  submitted_at    TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assessment_id, student_id)
);

-- Bulk upload jobs (for teacher CSV/Excel uploads)
CREATE TABLE bulk_upload_jobs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id      UUID NOT NULL REFERENCES teachers(id),
  assessment_id   UUID REFERENCES assessments(id),
  file_url        TEXT NOT NULL,
  file_name       VARCHAR(255),
  status          job_status NOT NULL DEFAULT 'pending',
  total_rows      INT,
  processed_rows  INT DEFAULT 0,
  error_rows      INT DEFAULT 0,
  errors          JSONB, -- array of {row, student_id, error}
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ANALYTICS (Materialised Snapshots)
-- ============================================================

-- Weekly analytics snapshot per student per subject
CREATE TABLE analytics_snapshots (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id      UUID REFERENCES subjects(id),
  learning_area_id UUID REFERENCES learning_areas(id),
  university_unit_id UUID REFERENCES university_units(id),
  academic_year   SMALLINT NOT NULL,
  term            SMALLINT,
  snapshot_week   DATE NOT NULL, -- Monday of the snapshot week
  rolling_avg     NUMERIC(5,2),
  trend_slope     NUMERIC(8,4), -- linear regression slope (positive = improving)
  assessment_count INT DEFAULT 0,
  highest_score   NUMERIC(5,2),
  lowest_score    NUMERIC(5,2),
  class_percentile NUMERIC(5,2), -- NOT shown to students
  competency_map  JSONB, -- {"strand_id": mastery_pct, ...}
  predicted_grade VARCHAR(3),
  improvement_velocity NUMERIC(8,4),
  computed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, subject_id, academic_year, term, snapshot_week)
);

-- Attendance records
CREATE TABLE attendance (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  school_id       UUID NOT NULL REFERENCES schools(id),
  subject_id      UUID REFERENCES subjects(id),
  attendance_date DATE NOT NULL,
  is_present      BOOLEAN NOT NULL,
  reason          VARCHAR(200),
  marked_by       UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, subject_id, attendance_date)
);

-- ============================================================
-- ASSIGNMENTS & TESTS
-- ============================================================

CREATE TABLE assignments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           VARCHAR(255) NOT NULL,
  description     TEXT,
  subject_id      UUID REFERENCES subjects(id),
  teacher_id      UUID NOT NULL REFERENCES teachers(id),
  grade_level     curriculum_level NOT NULL,
  class_stream    VARCHAR(20),
  school_id       UUID REFERENCES schools(id),
  due_date        TIMESTAMPTZ NOT NULL,
  max_marks       NUMERIC(6,2) DEFAULT 100,
  attachment_url  TEXT,
  instructions    TEXT,
  is_published    BOOLEAN DEFAULT false,
  academic_year   SMALLINT NOT NULL,
  term            SMALLINT CHECK (term BETWEEN 1 AND 3),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE assignment_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id   UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  content         TEXT,
  file_url        TEXT,
  submitted_at    TIMESTAMPTZ DEFAULT NOW(),
  marks_awarded   NUMERIC(6,2),
  feedback        TEXT,
  graded_by       UUID REFERENCES teachers(id),
  graded_at       TIMESTAMPTZ,
  is_late         BOOLEAN GENERATED ALWAYS AS (submitted_at > (
    SELECT due_date FROM assignments WHERE id = assignment_id
  )) STORED,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assignment_id, student_id)
);

-- Virtual Tests (MCQ + Structured)
CREATE TABLE virtual_tests (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           VARCHAR(255) NOT NULL,
  subject_id      UUID REFERENCES subjects(id),
  teacher_id      UUID NOT NULL REFERENCES teachers(id),
  grade_level     curriculum_level NOT NULL,
  class_stream    VARCHAR(20),
  school_id       UUID REFERENCES schools(id),
  duration_minutes INT NOT NULL DEFAULT 60,
  total_marks     NUMERIC(6,2) NOT NULL DEFAULT 100,
  instructions    TEXT,
  available_from  TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  is_randomised   BOOLEAN DEFAULT true,
  is_published    BOOLEAN DEFAULT false,
  academic_year   SMALLINT NOT NULL,
  term            SMALLINT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE test_questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id         UUID NOT NULL REFERENCES virtual_tests(id) ON DELETE CASCADE,
  question_type   VARCHAR(20) NOT NULL, -- 'mcq', 'structured', 'true_false'
  question_text   TEXT NOT NULL,
  image_url       TEXT,
  options         JSONB, -- [{id, text, is_correct}] for MCQ
  correct_answer  TEXT, -- for structured
  marks           NUMERIC(4,2) NOT NULL DEFAULT 1,
  strand_id       UUID REFERENCES strands(id),
  display_order   SMALLINT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE test_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id         UUID NOT NULL REFERENCES virtual_tests(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  answers         JSONB NOT NULL, -- {question_id: answer}
  score           NUMERIC(6,2),
  percentage      NUMERIC(5,2),
  started_at      TIMESTAMPTZ DEFAULT NOW(),
  submitted_at    TIMESTAMPTZ,
  time_taken_seconds INT,
  auto_graded     BOOLEAN DEFAULT false,
  needs_review    BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(test_id, student_id)
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type            notification_type NOT NULL,
  title           VARCHAR(255) NOT NULL,
  body            TEXT,
  data            JSONB, -- additional payload
  is_read         BOOLEAN DEFAULT false,
  sent_sms        BOOLEAN DEFAULT false,
  sent_push       BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SUBSCRIPTIONS & PAYMENTS
-- ============================================================

CREATE TABLE subscription_plans (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(100) NOT NULL, -- "Mstari Premium"
  tier            subscription_tier NOT NULL,
  price_kes       NUMERIC(8,2) NOT NULL,
  duration_days   INT NOT NULL,
  features        JSONB, -- list of feature keys
  is_active       BOOLEAN DEFAULT true
);

CREATE TABLE payment_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id       UUID NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  plan_id         UUID NOT NULL REFERENCES subscription_plans(id),
  amount_kes      NUMERIC(8,2) NOT NULL,
  mpesa_code      VARCHAR(50) UNIQUE, -- M-Pesa receipt code
  mpesa_phone     VARCHAR(20),
  checkout_request_id VARCHAR(100), -- Daraja STK push ID
  status          VARCHAR(20) DEFAULT 'pending', -- pending, completed, failed
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_students_updated_at BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_results_updated_at BEFORE UPDATE ON assessment_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_assessments_updated_at BEFORE UPDATE ON assessments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-compute grade letter from percentage
CREATE OR REPLACE FUNCTION compute_grade_letter()
RETURNS TRIGGER AS $$
BEGIN
  NEW.grade_letter := CASE
    WHEN NEW.percentage >= 80 THEN 'A'
    WHEN NEW.percentage >= 75 THEN 'A-'
    WHEN NEW.percentage >= 70 THEN 'B+'
    WHEN NEW.percentage >= 65 THEN 'B'
    WHEN NEW.percentage >= 60 THEN 'B-'
    WHEN NEW.percentage >= 55 THEN 'C+'
    WHEN NEW.percentage >= 50 THEN 'C'
    WHEN NEW.percentage >= 45 THEN 'C-'
    WHEN NEW.percentage >= 40 THEN 'D+'
    WHEN NEW.percentage >= 35 THEN 'D'
    ELSE 'E'
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_grade_letter BEFORE INSERT OR UPDATE ON assessment_results
  FOR EACH ROW EXECUTE FUNCTION compute_grade_letter();

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_students_school ON students(school_id);
CREATE INDEX idx_students_grade ON students(grade_level);
CREATE INDEX idx_students_nemis ON students(nemis_number);
CREATE INDEX idx_psl_parent ON parent_student_links(parent_id);
CREATE INDEX idx_psl_student ON parent_student_links(student_id);
CREATE INDEX idx_results_assessment ON assessment_results(assessment_id);
CREATE INDEX idx_results_student ON assessment_results(student_id);
CREATE INDEX idx_assessments_subject ON assessments(subject_id);
CREATE INDEX idx_assessments_school ON assessments(school_id, academic_year, term);
CREATE INDEX idx_analytics_student ON analytics_snapshots(student_id, academic_year);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_assignments_teacher ON assignments(teacher_id);
CREATE INDEX idx_content_subject ON content_resources(subject_id);
CREATE INDEX idx_subjects_level ON subjects(level, pathway);
CREATE INDEX idx_strands_subject ON strands(subject_id);

-- Full-text search on content
CREATE INDEX idx_content_fts ON content_resources
  USING gin(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_student_links ENABLE ROW LEVEL SECURITY;

-- Users can only see their own record (plus admins see all)
CREATE POLICY users_own_record ON users
  USING (id = auth.uid() OR
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')));

-- Parents can only see results of their linked children
CREATE POLICY results_parent_view ON assessment_results
  USING (
    student_id IN (
      SELECT psl.student_id FROM parent_student_links psl
      JOIN parents p ON p.id = psl.parent_id
      JOIN users u ON u.id = p.id
      WHERE u.auth_id = auth.uid() AND psl.verified_at IS NOT NULL
    )
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.auth_id = auth.uid()
      AND u.role IN ('teacher', 'admin', 'super_admin')
    )
  );

-- Students see only their own results
CREATE POLICY results_student_view ON assessment_results
  FOR SELECT USING (
    student_id IN (
      SELECT s.id FROM students s
      JOIN users u ON u.id = s.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Notifications visible only to the recipient
CREATE POLICY notifications_own ON notifications
  USING (
    user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );
