// Runs automatically when the app starts. Creates the new tables / columns if they are missing,
// so you never have to edit the database by hand (works on MySQL and MariaDB/XAMPP).
const { db } = require('./db');

const hasColumn = async (table, column) => {
  const [rows] = await db.query(
    'SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
    [table, column]
  );
  return rows.length > 0;
};

async function ensureSchema() {
  // Job board
  await db.query(`CREATE TABLE IF NOT EXISTS jobs (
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
  )`);
  // Announcements (shown in the home page slider)
  await db.query(`CREATE TABLE IF NOT EXISTS announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    body TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  // New alumni columns
  if (!(await hasColumn('alumni', 'open_to_mentor')))
    await db.query('ALTER TABLE alumni ADD COLUMN open_to_mentor BOOLEAN DEFAULT FALSE');
  if (!(await hasColumn('alumni', 'featured')))
    await db.query('ALTER TABLE alumni ADD COLUMN featured BOOLEAN DEFAULT FALSE');

  // Structured mentorship requests; existing email-based requests remain supported.
  await db.query(`CREATE TABLE IF NOT EXISTS mentorship_requests (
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
    CONSTRAINT fk_mentorship_requester FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_mentorship_mentor FOREIGN KEY (mentor_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_mentorship_alumni FOREIGN KEY (mentor_alumni_id) REFERENCES alumni(id) ON DELETE CASCADE
  )`);
}

module.exports = { ensureSchema };
