-- ============================================================
-- MSTARI SEED DATA — KICD 2026 CBC Curriculum
-- ============================================================

-- Curriculum Level Configs
INSERT INTO curriculum_configs (level, tier, display_name, age_range, has_pathway) VALUES
  ('PP1',     'early_years',  'Pre-Primary 1',  '4-5 years',  false),
  ('PP2',     'early_years',  'Pre-Primary 2',  '5-6 years',  false),
  ('G1',      'primary',      'Grade 1',        '6-7 years',  false),
  ('G2',      'primary',      'Grade 2',        '7-8 years',  false),
  ('G3',      'primary',      'Grade 3',        '8-9 years',  false),
  ('G4',      'primary',      'Grade 4',        '9-10 years', false),
  ('G5',      'primary',      'Grade 5',        '10-11 years',false),
  ('G6',      'primary',      'Grade 6',        '11-12 years',false),
  ('G7',      'junior',       'Grade 7',        '12-13 years',false),
  ('G8',      'junior',       'Grade 8',        '13-14 years',false),
  ('G9',      'junior',       'Grade 9',        '14-15 years',false),
  ('G10',     'senior',       'Grade 10',       '15-16 years',true),
  ('G11',     'senior',       'Grade 11',       '16-17 years',true),
  ('G12',     'senior',       'Grade 12',       '17-18 years',true),
  ('UNI_Y1',  'university',   'University Year 1', NULL,      false),
  ('UNI_Y2',  'university',   'University Year 2', NULL,      false),
  ('UNI_Y3',  'university',   'University Year 3', NULL,      false),
  ('UNI_Y4',  'university',   'University Year 4', NULL,      false);

-- ============================================================
-- LEARNING AREAS — PP1 and PP2 (KICD Term)
-- ============================================================

INSERT INTO learning_areas (code, name, level, description, icon_name, color_hex, display_order) VALUES
  ('LA_PP1_MATH',   'Mathematical Activities',           'PP1', 'Counting, patterns, shapes and early numeracy', 'calculator', '#4CAF50', 1),
  ('LA_PP1_LNG_EN', 'Language Activities (English)',     'PP1', 'Phonics, listening, speaking and early literacy in English', 'book-open', '#2196F3', 2),
  ('LA_PP1_LNG_SW', 'Language Activities (Kiswahili)',   'PP1', 'Sarufi ya msingi, kusikiliza, kusema na kusoma', 'book', '#FF9800', 3),
  ('LA_PP1_ENV',    'Environmental Activities',          'PP1', 'Living things, weather, community and environment', 'leaf', '#8BC34A', 4),
  ('LA_PP1_ARTS',   'Psychomotor & Creative Arts',       'PP1', 'Drawing, painting, music, movement and physical play', 'palette', '#E91E63', 5),
  ('LA_PP1_RE',     'Religious Education Activities',    'PP1', 'Moral values, faith stories and character formation', 'heart', '#9C27B0', 6),
  ('LA_PP2_MATH',   'Mathematical Activities',           'PP2', 'Advanced counting, addition, subtraction, measurement', 'calculator', '#4CAF50', 1),
  ('LA_PP2_LNG_EN', 'Language Activities (English)',     'PP2', 'Phonics consolidation, reading readiness, basic writing', 'book-open', '#2196F3', 2),
  ('LA_PP2_LNG_SW', 'Language Activities (Kiswahili)',   'PP2', 'Kusoma maneno na sentensi fupi, uandishi wa msingi', 'book', '#FF9800', 3),
  ('LA_PP2_ENV',    'Environmental Activities',          'PP2', 'Plants, animals, my school, my home and self-care', 'leaf', '#8BC34A', 4),
  ('LA_PP2_ARTS',   'Psychomotor & Creative Arts',       'PP2', 'Scissors, clay, rhythm, dance and gross motor skills', 'palette', '#E91E63', 5),
  ('LA_PP2_RE',     'Religious Education Activities',    'PP2', 'Bible/Quran/Gita stories, gratitude, honesty', 'heart', '#9C27B0', 6);

-- ============================================================
-- SUBJECTS — Grade 1-9 (Primary + Junior)
-- ============================================================

INSERT INTO subjects (code, name, level, is_compulsory, color_hex, display_order) VALUES
  -- Grade 1-3 (Lower Primary)
  ('ENG_G1',    'English',                   'G1', true,  '#2196F3', 1),
  ('KIS_G1',    'Kiswahili',                 'G1', true,  '#FF9800', 2),
  ('MATH_G1',   'Mathematics',               'G1', true,  '#4CAF50', 3),
  ('ENV_G1',    'Environmental Activities',  'G1', true,  '#8BC34A', 4),
  ('CRE_G1',    'CRE/IRE/HRE',              'G1', true,  '#9C27B0', 5),
  ('ARTS_G1',   'Creative Arts',             'G1', true,  '#E91E63', 6),
  ('HYGIENE_G1','Hygiene & Nutrition',        'G1', true,  '#00BCD4', 7),
  -- Grade 4-6 (Upper Primary)
  ('ENG_G4',    'English',                   'G4', true,  '#2196F3', 1),
  ('KIS_G4',    'Kiswahili',                 'G4', true,  '#FF9800', 2),
  ('MATH_G4',   'Mathematics',               'G4', true,  '#4CAF50', 3),
  ('SCI_G4',    'Science & Technology',      'G4', true,  '#009688', 4),
  ('SST_G4',    'Social Studies',            'G4', true,  '#795548', 5),
  ('CRE_G4',    'CRE/IRE/HRE',              'G4', true,  '#9C27B0', 6),
  ('ARTS_G4',   'Creative Arts & Sports',    'G4', true,  '#E91E63', 7),
  ('AGRI_G4',   'Agriculture',               'G4', false, '#8BC34A', 8),
  -- Grade 7-9 (Junior School)
  ('ENG_G7',    'English',                   'G7', true,  '#2196F3', 1),
  ('KIS_G7',    'Kiswahili & Kenya Sign Lang','G7', true, '#FF9800', 2),
  ('MATH_G7',   'Mathematics',               'G7', true,  '#4CAF50', 3),
  ('INTEG_SCI', 'Integrated Science',        'G7', true,  '#009688', 4),
  ('HEALTH_G7', 'Health Education',          'G7', true,  '#F44336', 5),
  ('PRE_TECH',  'Pre-Technical Studies',     'G7', true,  '#607D8B', 6),
  ('BUSI_G7',   'Business Studies',          'G7', true,  '#795548', 7),
  ('AGRI_G7',   'Agriculture',               'G7', false, '#8BC34A', 8),
  ('LIFE_SKILLS','Life Skills Education',    'G7', true,  '#FF5722', 9);

-- Grade 10-12 STEM Pathway
INSERT INTO subjects (code, name, level, pathway, is_compulsory, color_hex, display_order) VALUES
  ('MATH_G10_STEM',   'Mathematics',        'G10', 'STEM', true,  '#4CAF50', 1),
  ('ENG_G10',         'English',            'G10', 'STEM', true,  '#2196F3', 2),
  ('KIS_G10',         'Kiswahili',          'G10', 'STEM', true,  '#FF9800', 3),
  ('BIO_G10',         'Biology',            'G10', 'STEM', false, '#8BC34A', 4),
  ('CHEM_G10',        'Chemistry',          'G10', 'STEM', false, '#00BCD4', 5),
  ('PHY_G10',         'Physics',            'G10', 'STEM', false, '#607D8B', 6),
  ('COMP_SCI_G10',    'Computer Science',   'G10', 'STEM', false, '#9C27B0', 7),
  ('TECH_DRAW_G10',   'Technical Drawing',  'G10', 'STEM', false, '#FF5722', 8),
  ('AGRI_SCI_G10',    'Agriculture Science','G10', 'STEM', false, '#8BC34A', 9),
  -- Social Sciences Pathway G10
  ('HIST_G10',     'History & Government',  'G10', 'SOCIAL_SCIENCES', true,  '#795548', 1),
  ('GEO_G10',      'Geography',             'G10', 'SOCIAL_SCIENCES', true,  '#009688', 2),
  ('BUSI_G10',     'Business Studies',      'G10', 'SOCIAL_SCIENCES', false, '#FF9800', 3),
  ('ECON_G10',     'Economics',             'G10', 'SOCIAL_SCIENCES', false, '#F44336', 4),
  ('FRENCH_G10',   'French',                'G10', 'SOCIAL_SCIENCES', false, '#3F51B5', 5),
  -- Arts & Sports Science Pathway G10
  ('MUSIC_G10',    'Music',                 'G10', 'ARTS_AND_SPORTS_SCIENCE', true,  '#E91E63', 1),
  ('FINE_ART_G10', 'Fine Art & Design',     'G10', 'ARTS_AND_SPORTS_SCIENCE', true,  '#FF5722', 2),
  ('SPORTS_G10',   'Sports Science',        'G10', 'ARTS_AND_SPORTS_SCIENCE', true,  '#4CAF50', 3),
  ('PERF_ARTS_G10','Performing Arts',        'G10', 'ARTS_AND_SPORTS_SCIENCE', false, '#9C27B0', 4);

-- ============================================================
-- UNIVERSITY PROGRAMMES
-- ============================================================

INSERT INTO programmes (code, name, short_name, faculty, duration_years) VALUES
  ('BCOM',   'Bachelor of Commerce',             'B.Com',    'Business',     4),
  ('BCS',    'Bachelor of Computer Science',     'B.Sc CS',  'Science',      4),
  ('MBChB',  'Bachelor of Medicine & Surgery',   'MBChB',    'Medicine',     6),
  ('LLB',    'Bachelor of Laws',                 'LLB',      'Law',          4),
  ('BED',    'Bachelor of Education',            'B.Ed',     'Education',    4),
  ('BENG',   'Bachelor of Engineering',          'B.Eng',    'Engineering',  5),
  ('BAED',   'Bachelor of Arts in Education',    'B.A Ed',   'Education',    4),
  ('BNURS',  'Bachelor of Nursing',              'BNSc',     'Health',       4);

-- Common Units (mandatory across all programmes)
INSERT INTO university_units (code, name, type, credits, year_of_study, semester, description) VALUES
  ('COM101', 'Communication Skills',      'COMMON', 3, 1, 1, 'Academic writing, oral presentation, and professional communication'),
  ('ICT101', 'Digital Literacy',          'COMMON', 2, 1, 1, 'Digital tools, internet safety, and productivity software'),
  ('HLT101', 'Health Literacy',           'COMMON', 2, 1, 2, 'Personal health, wellness, and preventive healthcare'),
  ('ETH101', 'Ethics & Governance',       'COMMON', 2, 2, 1, 'Professional ethics, governance, and civic responsibility'),
  ('ELN101', 'Entrepreneurship & Innovation', 'COMMON', 3, 2, 2, 'Business mindset, opportunity identification, and innovation');

-- B.Com Core Units (Year 1)
INSERT INTO university_units (code, name, type, credits, year_of_study, semester, description) VALUES
  ('ACC101', 'Principles of Accounting',       'CORE', 3, 1, 1, 'Double-entry bookkeeping, trial balance, and financial statements'),
  ('BUS101', 'Business Mathematics',           'CORE', 3, 1, 1, 'Commercial arithmetic, statistics, and quantitative methods'),
  ('ECO101', 'Introduction to Economics',      'CORE', 3, 1, 1, 'Micro and macro economic principles in the Kenyan context'),
  ('BUS102', 'Fundamentals of Management',     'CORE', 2, 1, 1, 'Management theories, planning, organizing, leading, and controlling'),
  ('ACC102', 'Financial Accounting',           'CORE', 3, 1, 2, 'Preparation of final accounts for sole traders and partnerships'),
  ('MKT101', 'Principles of Marketing',        'CORE', 3, 1, 2, 'Marketing mix, consumer behaviour, and market segmentation'),
  ('LAW101', 'Business Law',                   'CORE', 3, 1, 2, 'Contract law, sale of goods, and business entities in Kenya'),
  ('FIN201', 'Financial Management',           'CORE', 3, 2, 1, 'Capital structure, investment appraisal, and working capital'),
  ('ACC201', 'Cost & Management Accounting',   'CORE', 3, 2, 1, 'Costing methods, budgeting, and variance analysis'),
  ('HRM201', 'Human Resource Management',      'CORE', 3, 2, 2, 'Recruitment, training, performance management, and labour law');

-- B.CS Core Units (Year 1)
INSERT INTO university_units (code, name, type, credits, year_of_study, semester, description) VALUES
  ('CS101',  'Introduction to Programming',    'CORE', 3, 1, 1, 'Python fundamentals, algorithms, and problem solving'),
  ('CS102',  'Discrete Mathematics',           'CORE', 3, 1, 1, 'Logic, sets, graph theory, and combinatorics'),
  ('CS103',  'Computer Organisation',          'CORE', 3, 1, 2, 'CPU architecture, memory, and instruction sets'),
  ('CS104',  'Data Structures & Algorithms',   'CORE', 3, 1, 2, 'Arrays, linked lists, trees, sorting and searching'),
  ('CS201',  'Database Systems',               'CORE', 3, 2, 1, 'Relational databases, SQL, ER modelling, and normalisation'),
  ('CS202',  'Web Technologies',               'CORE', 3, 2, 1, 'HTML, CSS, JavaScript, and modern web frameworks'),
  ('CS203',  'Operating Systems',              'CORE', 3, 2, 2, 'Process management, memory management, and file systems'),
  ('CS204',  'Software Engineering',           'CORE', 3, 2, 2, 'SDLC, agile methods, UML, and project management');

-- Sample Nairobi school for seeding
INSERT INTO schools (name, nemis_code, type, county, sub_county, email, phone) VALUES
  ('Mstari Demo School', 'NRB-001-DEMO', 'mixed', 'Nairobi', 'Westlands', 'demo@mstari.co.ke', '+254700000001');

-- Subscription Plans
INSERT INTO subscription_plans (name, tier, price_kes, duration_days, features) VALUES
  ('Mstari Free',    'free',     0,    365, '["results_view", "basic_curriculum", "assignments_view"]'),
  ('Mstari Standard',  'standard', 299,  30, '["results_view", "full_curriculum", "assignments", "virtual_tests", "downloads"]'),
  ('Mstari Premium',   'premium',  599,  30, '["results_view", "full_curriculum", "assignments", "virtual_tests", "downloads", "analytics_dashboard", "ai_recommendations", "multi_child", "smart_alerts"]');
