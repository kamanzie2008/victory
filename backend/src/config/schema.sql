-- VASIRAMS Database Schema
CREATE DATABASE IF NOT EXISTS vasirams;
USE vasirams;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('SUPER_ADMIN','DOS','TEACHER') NOT NULL DEFAULT 'TEACHER',
  status ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Academic Years
CREATE TABLE IF NOT EXISTS academic_years (
  id VARCHAR(36) PRIMARY KEY,
  year_name VARCHAR(20) NOT NULL UNIQUE,
  status ENUM('active','closed','archived') NOT NULL DEFAULT 'active',
  start_date DATE,
  end_date DATE,
  created_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Terms
CREATE TABLE IF NOT EXISTS terms (
  id VARCHAR(36) PRIMARY KEY,
  academic_year_id VARCHAR(36) NOT NULL,
  term_name ENUM('Term 1','Term 2','Term 3') NOT NULL,
  status ENUM('open','closed','future') NOT NULL DEFAULT 'future',
  start_date DATE,
  end_date DATE,
  opened_by VARCHAR(36),
  closed_by VARCHAR(36),
  opened_at TIMESTAMP NULL,
  closed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  UNIQUE KEY unique_term (academic_year_id, term_name)
);

-- Departments
CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subjects
CREATE TABLE IF NOT EXISTS subjects (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  department_id VARCHAR(36) DEFAULT NULL,
  max_cat_score INT DEFAULT 40,
  max_exam_score INT DEFAULT 60,
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- Classes
CREATE TABLE IF NOT EXISTS classes (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  level VARCHAR(20),
  stream VARCHAR(10),
  capacity INT DEFAULT 40,
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Teachers (extended from users)
CREATE TABLE IF NOT EXISTS teachers (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) UNIQUE NOT NULL,
  teacher_id_code VARCHAR(30) UNIQUE NOT NULL,
  qualification VARCHAR(200),
  department_id VARCHAR(36) DEFAULT NULL,
  employment_date DATE,
  status ENUM('active','inactive') DEFAULT 'active',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
);

-- Teacher Assignments (class + subject)
CREATE TABLE IF NOT EXISTS teacher_assignments (
  id VARCHAR(36) PRIMARY KEY,
  teacher_id VARCHAR(36) NOT NULL,
  class_id VARCHAR(36) NOT NULL,
  subject_id VARCHAR(36) NOT NULL,
  academic_year_id VARCHAR(36) NOT NULL,
  assigned_by VARCHAR(36),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  UNIQUE KEY unique_assignment (teacher_id, class_id, subject_id, academic_year_id)
);

-- Students
CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(36) PRIMARY KEY,
  student_id_code VARCHAR(30) UNIQUE NOT NULL,
  registration_number VARCHAR(50) UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  gender ENUM('Male','Female') NOT NULL,
  date_of_birth DATE,
  age INT,
  current_class_id VARCHAR(36),
  academic_year_id VARCHAR(36),
  parent_name VARCHAR(200),
  parent_phone VARCHAR(20),
  address TEXT,
  admission_date DATE,
  status ENUM('active','graduated','suspended','transferred') DEFAULT 'active',
  photo_url VARCHAR(255),
  created_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (current_class_id) REFERENCES classes(id) ON DELETE SET NULL,
  FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL
);

-- Marks
CREATE TABLE IF NOT EXISTS marks (
  id VARCHAR(36) PRIMARY KEY,
  student_id VARCHAR(36) NOT NULL,
  subject_id VARCHAR(36) NOT NULL,
  class_id VARCHAR(36) NOT NULL,
  teacher_id VARCHAR(36) NOT NULL,
  academic_year_id VARCHAR(36) NOT NULL,
  term_id VARCHAR(36) NOT NULL,
  period ENUM('CAT 1','CAT 2','Mid Term','End Term Exam') NOT NULL,
  assessment_date DATE,
  cat_score DECIMAL(5,2) DEFAULT NULL,
  exam_score DECIMAL(5,2) DEFAULT NULL,
  total_score DECIMAL(5,2) GENERATED ALWAYS AS (IFNULL(cat_score,0) + IFNULL(exam_score,0)) STORED,
  grade VARCHAR(2) GENERATED ALWAYS AS (
    CASE
      WHEN (IFNULL(cat_score,0) + IFNULL(exam_score,0)) >= 75 THEN 'A'
      WHEN (IFNULL(cat_score,0) + IFNULL(exam_score,0)) >= 65 THEN 'B'
      WHEN (IFNULL(cat_score,0) + IFNULL(exam_score,0)) >= 50 THEN 'C'
      WHEN (IFNULL(cat_score,0) + IFNULL(exam_score,0)) >= 40 THEN 'D'
      ELSE 'F'
    END
  ) STORED,
  status ENUM('draft','submitted','approved','locked') DEFAULT 'draft',
  submitted_at TIMESTAMP NULL,
  approved_by VARCHAR(36),
  approved_at TIMESTAMP NULL,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE,
  UNIQUE KEY unique_mark (student_id, subject_id, academic_year_id, term_id, period)
);

-- Student Promotion History
CREATE TABLE IF NOT EXISTS promotions (
  id VARCHAR(36) PRIMARY KEY,
  student_id VARCHAR(36) NOT NULL,
  from_class_id VARCHAR(36),
  to_class_id VARCHAR(36),
  from_year_id VARCHAR(36),
  to_year_id VARCHAR(36),
  promotion_type ENUM('promoted','graduated','repeated','transferred') DEFAULT 'promoted',
  promoted_by VARCHAR(36),
  promoted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  remarks TEXT,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id VARCHAR(36),
  details JSON,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Class Teacher Assignments
CREATE TABLE IF NOT EXISTS class_teachers (
  id VARCHAR(36) PRIMARY KEY,
  class_id VARCHAR(36) NOT NULL,
  teacher_id VARCHAR(36) NOT NULL,
  academic_year_id VARCHAR(36) NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  UNIQUE KEY unique_class_teacher (class_id, academic_year_id)
);

-- Psychomotor Skills
CREATE TABLE IF NOT EXISTS psychomotor_skills (
  id VARCHAR(36) PRIMARY KEY,
  student_id VARCHAR(36) NOT NULL,
  term_id VARCHAR(36) NOT NULL,
  handwriting INT DEFAULT NULL CHECK (handwriting BETWEEN 1 AND 5),
  verbal_fluency INT DEFAULT NULL CHECK (verbal_fluency BETWEEN 1 AND 5),
  games INT DEFAULT NULL CHECK (games BETWEEN 1 AND 5),
  sports INT DEFAULT NULL CHECK (sports BETWEEN 1 AND 5),
  handling_tools INT DEFAULT NULL CHECK (handling_tools BETWEEN 1 AND 5),
  drawing_painting INT DEFAULT NULL CHECK (drawing_painting BETWEEN 1 AND 5),
  musical_skills INT DEFAULT NULL CHECK (musical_skills BETWEEN 1 AND 5),
  recorded_by VARCHAR(36),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE,
  UNIQUE KEY unique_psychomotor (student_id, term_id)
);

-- Seed default admin
INSERT IGNORE INTO users (id, username, email, password, role, status, first_name, last_name, phone)
VALUES (
  'admin-001',
  'superadmin',
  'admin@victoir.edu',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: password
  'SUPER_ADMIN',
  'active',
  'Super',
  'Admin',
  '08140051255'
);

-- Seed default department
INSERT IGNORE INTO departments (id, name, description) VALUES ('dept-001', 'General', 'Default department');

-- Seed default academic year
INSERT IGNORE INTO academic_years (id, year_name, status, start_date, end_date) VALUES ('ay-001', '2024/2025', 'active', '2024-01-01', '2024-12-31');
