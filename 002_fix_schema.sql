-- Fix assignment_submissions (no subquery in generated column)
CREATE TABLE IF NOT EXISTS assignment_submissions (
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
  is_late         BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assignment_id, student_id)
);

CREATE OR REPLACE FUNCTION set_is_late()
RETURNS TRIGGER AS $$
BEGIN
  SELECT (NEW.submitted_at > a.due_date) INTO NEW.is_late
  FROM assignments a WHERE a.id = NEW.assignment_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_set_is_late
BEFORE INSERT ON assignment_submissions
FOR EACH ROW EXECUTE FUNCTION set_is_late();

CREATE TABLE IF NOT EXISTS virtual_tests (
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

CREATE TABLE IF NOT EXISTS test_questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id         UUID NOT NULL REFERENCES virtual_tests(id) ON DELETE CASCADE,
  question_type   VARCHAR(20) NOT NULL,
  question_text   TEXT NOT NULL,
  image_url       TEXT,
  options         JSONB,
  correct_answer  TEXT,
  marks           NUMERIC(4,2) NOT NULL DEFAULT 1,
  strand_id       UUID REFERENCES strands(id),
  display_order   SMALLINT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id         UUID NOT NULL REFERENCES virtual_tests(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  answers         JSONB NOT NULL,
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

CREATE TABLE IF NOT EXISTS notifications (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type            notification_type NOT NULL,
  title           VARCHAR(255) NOT NULL,
  body            TEXT,
  data            JSONB,
  is_read         BOOLEAN DEFAULT false,
  sent_sms        BOOLEAN DEFAULT false,
  sent_push       BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(100) NOT NULL,
  tier            subscription_tier NOT NULL,
  price_kes       NUMERIC(8,2) NOT NULL,
  duration_days   INT NOT NULL,
  features        JSONB,
  is_active       BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id       UUID NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  plan_id         UUID NOT NULL REFERENCES subscription_plans(id),
  amount_kes      NUMERIC(8,2) NOT NULL,
  mpesa_code      VARCHAR(50) UNIQUE,
  mpesa_phone     VARCHAR(20),
  checkout_request_id VARCHAR(100),
  status          VARCHAR(20) DEFAULT 'pending',
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_students_school ON students(school_id);
CREATE INDEX IF NOT EXISTS idx_students_grade ON students(grade_level);
CREATE INDEX IF NOT EXISTS idx_psl_parent ON parent_student_links(parent_id);
CREATE INDEX IF NOT EXISTS idx_psl_student ON parent_student_links(student_id);
CREATE INDEX IF NOT EXISTS idx_results_assessment ON assessment_results(assessment_id);
CREATE INDEX IF NOT EXISTS idx_results_student ON assessment_results(student_id);
CREATE INDEX IF NOT EXISTS idx_analytics_student ON analytics_snapshots(student_id, academic_year);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subjects_level ON subjects(level, pathway);
