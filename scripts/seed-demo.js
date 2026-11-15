// Demo data for presentations:  node scripts/seed-demo.js
// Remove it again with:          node scripts/seed-demo.js --remove
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, pool } = require('../db');
const { ensureSchema } = require('../migrate');

const EMAIL_DOMAIN = '@demo.alumni'; // every demo account uses this, so it can be removed safely
const people = [
  ['Ayesha Khan', 'Computer Science', 2022, 'Software Engineer', 'Systems Limited', 'Employed', 'Python, JavaScript, MySQL', 1, 1, 'Started as an intern and now lead the backend team. Happy to guide juniors.'],
  ['Hamza Ali', 'Software Engineering', 2021, 'Full Stack Developer', 'Arbisoft', 'Employed', 'Node.js, JavaScript, MySQL', 1, 1, 'Built three products used by 50k+ people. Open source enthusiast.'],
  ['Sana Memon', 'Information Technology', 2023, 'Data Analyst', 'Engro', 'Employed', 'Python, MySQL', 0, 1, 'Turned my love for spreadsheets into a data career.'],
  ['Bilal Ahmed', 'Computer Science', 2020, 'Founder', 'CodeNest', 'Self Employed', 'JavaScript, Node.js, PHP', 1, 1, 'Founded a startup right after graduation. Ask me anything about freelancing.'],
  ['Fatima Shaikh', 'Business Administration', 2022, 'Marketing Lead', 'Daraz', 'Employed', 'HTML, CSS', 0, 0, ''],
  ['Usman Raza', 'Electrical Engineering', 2019, 'Project Engineer', 'K-Electric', 'Employed', 'Python', 1, 0, ''],
  ['Mariam Soomro', 'Computer Science', 2024, 'Junior Developer', 'NetSol', 'Employed', 'HTML, CSS, JavaScript', 0, 0, ''],
  ['Danish Lashari', 'Information Technology', 2024, '', '', 'Student', 'PHP, MySQL', 0, 0, ''],
  ['Hira Baloch', 'Software Engineering', 2023, 'QA Engineer', '10Pearls', 'Employed', 'JavaScript, Python', 0, 0, ''],
  ['Zain Abbas', 'Computer Science', 2018, 'Senior Engineer', 'Careem', 'Employed', 'Node.js, Python, MySQL', 1, 0, ''],
];
const jobs = [
  ['Junior Node.js Developer', 'CodeNest', 'Karachi', 'Full-time', 'Work on REST APIs with Express and MySQL. Fresh graduates welcome.'],
  ['Frontend Internship', 'Systems Limited', 'Lahore', 'Internship', 'Three-month paid internship building React interfaces.'],
  ['Data Analyst', 'Engro', 'Karachi', 'Full-time', 'Dashboards, SQL and reporting for the supply chain team.'],
  ['Remote QA Engineer', '10Pearls', 'Remote', 'Remote', 'Manual and automated testing for international clients.'],
];
const days = (n, h) => { const d = new Date(Date.now() + n * 864e5); d.setHours(h, 0, 0, 0); const p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:00:00`; };
const events = [
  ['Annual Alumni Reunion', 'Sukkur IBA Campus', 'A day of reunions, stories and food with your old classmates.', days(21, 17)],
  ['Career Fair & Networking', 'Auditorium', 'Meet hiring alumni from top companies and share your CV.', days(50, 10)],
  ['Tech Talk: From Campus to Career', 'Online (Zoom)', 'Alumni share how they landed their first job.', days(80, 19)],
];
const announcements = [
  ['Alumni Reunion 2027 is open!', 'Register now and RSVP on the Events page.'],
  ['Mentors wanted', 'Tick "open to mentor" in your profile and help a student.'],
];

(async () => {
  await ensureSchema();
  if (process.argv.includes('--remove')) {
    await db.query('DELETE FROM users WHERE email LIKE ?', [`%${EMAIL_DOMAIN}`]);
    await db.query('DELETE FROM jobs WHERE title IN (?)', [jobs.map((j) => j[0])]);
    await db.query('DELETE FROM events WHERE title IN (?)', [events.map((e) => e[0])]);
    await db.query('DELETE FROM announcements WHERE title IN (?)', [announcements.map((a) => a[0])]);
    console.log('Demo data removed.');
    return pool.end();
  }
  const hash = await bcrypt.hash('Demo12345', 10);
  let added = 0;
  for (const [name, dept, year, title, company, status, skills, mentor, featured, bio] of people) {
    const email = name.toLowerCase().replace(/ /g, '.') + EMAIL_DOMAIN;
    const [exists] = await db.query('SELECT id FROM users WHERE email=?', [email]);
    if (exists.length) continue;
    const [u] = await db.query('INSERT INTO users (email, password_hash) VALUES (?,?)', [email, hash]);
    await db.query(
      `INSERT INTO alumni (user_id, full_name, department, graduation_year, job_title, company, employment_status, skills, open_to_mentor, featured, bio, degree_program, newsletter)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,'BS',1)`,
      [u.insertId, name, dept, year, title || null, company || null, status, skills, mentor, featured, bio || null]);
    added++;
  }
  const [[{ n: jn }]] = await db.query('SELECT COUNT(*) AS n FROM jobs WHERE title IN (?)', [jobs.map((j) => j[0])]);
  if (!jn) for (const [t, c, l, ty, d] of jobs) await db.query('INSERT INTO jobs (title, company, location, job_type, description) VALUES (?,?,?,?,?)', [t, c, l, ty, d]);
  const [[{ n: en }]] = await db.query('SELECT COUNT(*) AS n FROM events WHERE title IN (?)', [events.map((e) => e[0])]);
  if (!en) for (const [t, l, d, when] of events) await db.query('INSERT INTO events (title, location, description, event_date) VALUES (?,?,?,?)', [t, l, d, when]);
  const [[{ n: an }]] = await db.query('SELECT COUNT(*) AS n FROM announcements WHERE title IN (?)', [announcements.map((a) => a[0])]);
  if (!an) for (const [t, b] of announcements) await db.query('INSERT INTO announcements (title, body) VALUES (?,?)', [t, b]);
  console.log(`Demo data ready: ${added} alumni, ${jobs.length} jobs, ${events.length} events, ${announcements.length} announcements.`);
  pool.end();
})().catch((e) => { console.error(e.code || e.message); process.exit(1); });
