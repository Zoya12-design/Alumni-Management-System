-- Alumni Management System schema (import in phpMyAdmin / MySQL)
CREATE DATABASE IF NOT EXISTS alumni_db;
USE alumni_db;

-- Lab 9: login accounts (authentication)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','alumni') NOT NULL DEFAULT 'alumni',
  reset_token_hash CHAR(64) NULL,          -- Lab 10: forgot-password email
  reset_expires DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Lab 7: alumni profile data (CRUD + uploads). One profile per user.
CREATE TABLE IF NOT EXISTS alumni (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30), dob DATE, gender VARCHAR(20),
  department VARCHAR(100), graduation_year INT, cgpa DECIMAL(3,2), degree_program VARCHAR(100),
  employment_status VARCHAR(50), company VARCHAR(150), job_title VARCHAR(100),
  skills TEXT, contact_preference VARCHAR(50), linkedin VARCHAR(255), bio TEXT,
  newsletter BOOLEAN DEFAULT FALSE,
  open_to_mentor BOOLEAN DEFAULT FALSE,   -- mentorship programme
  featured BOOLEAN DEFAULT FALSE,         -- shown in Success Stories (admin sets)
  profile_image VARCHAR(255), resume VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Events (second CRUD module)
CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  location VARCHAR(150),
  event_date DATETIME NOT NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Which alumni are attending which event
CREATE TABLE IF NOT EXISTS event_rsvps (
  event_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id, user_id),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
-- Job board (alumni post jobs for other alumni)
CREATE TABLE IF NOT EXISTS jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  posted_by INT NULL,
  title VARCHAR(150) NOT NULL,
  company VARCHAR(150) NOT NULL,
  location VARCHAR(120),
  job_type VARCHAR(30) NOT NULL DEFAULT 'Full-time',
  description TEXT,
  apply_link VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (posted_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Announcements (home page slider)
CREATE TABLE IF NOT EXISTS announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  body TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- (The "sessions" table for express-mysql-session is created automatically.)

-- Structured mentorship requests (also ensured by migrate.js on existing databases)
CREATE TABLE IF NOT EXISTS mentorship_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  requester_user_id INT NOT NULL,
  mentor_user_id INT NOT NULL,
  mentor_alumni_id INT NOT NULL,
  message TEXT NOT NULL,
  status ENUM('pending','accepted','declined','completed') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_mentorship_requester (requester_user_id),
  INDEX idx_mentorship_mentor_status (mentor_user_id, status),
  FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (mentor_alumni_id) REFERENCES alumni(id) ON DELETE CASCADE
);
