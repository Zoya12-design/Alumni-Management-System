// Safe, repeatable presentation data. Run: npm run seed:demo
// Remove only these demo records: npm run seed:demo -- --remove
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, pool } = require('../db');
const { ensureSchema } = require('../migrate');

const EMAIL_DOMAIN = '@demo.alumni';
const people = [
  ['Ayesha Khan','Computer Science',2022,'Software Engineer','Systems Limited','Employed','Python, JavaScript, MySQL',1,1,'[DEMO] Started as an intern and now leads a backend team. Happy to guide juniors.'],
  ['Hamza Ali','Software Engineering',2021,'Full Stack Developer','Arbisoft','Employed','Node.js, JavaScript, MySQL',1,1,'[DEMO] Built products used by thousands. Open-source enthusiast.'],
  ['Sana Memon','Information Technology',2023,'Data Analyst','Engro','Employed','Python, MySQL, Power BI',1,1,'[DEMO] Turned a love of data into a career.'],
  ['Bilal Ahmed','Computer Science',2020,'Founder','CodeNest','Self Employed','JavaScript, Node.js, PHP',1,1,'[DEMO] Founded a startup after graduation. Happy to discuss freelancing.'],
  ['Fatima Shaikh','Business Administration',2022,'Marketing Lead','Daraz','Employed','Marketing, Communication',0,0,'[DEMO] Interested in digital products and brand strategy.'],
  ['Usman Raza','Electrical Engineering',2019,'Project Engineer','K-Electric','Employed','Python, Project Management',1,0,'[DEMO] Works on engineering projects and career mentoring.'],
  ['Mariam Soomro','Computer Science',2024,'Junior Developer','NetSol','Employed','HTML, CSS, JavaScript',0,0,'[DEMO] Enjoys building accessible web experiences.'],
  ['Danish Lashari','Information Technology',2024,'','','Student','PHP, MySQL',0,0,'[DEMO] Final-year student exploring backend development.'],
  ['Hira Baloch','Software Engineering',2023,'QA Engineer','10Pearls','Employed','JavaScript, Python, Testing',0,0,'[DEMO] Interested in software quality and automation.'],
  ['Zain Abbas','Computer Science',2018,'Senior Engineer','Careem','Employed','Node.js, Python, MySQL',1,0,'[DEMO] Senior engineer with experience in scalable systems.'],
  ['Noor Ahmed','Computer Science',2021,'UI/UX Designer','Creative Labs','Employed','Figma, UI Design, CSS',1,0,'[DEMO] Helps students build strong design portfolios.'],
  ['Saad Qureshi','Software Engineering',2020,'Cloud Engineer','Systems Limited','Employed','AWS, Linux, Docker',1,0,'[DEMO] Cloud practitioner who enjoys mentoring beginners.'],
  ['Iqra Junejo','Information Technology',2022,'Data Scientist','TechVista','Employed','Python, SQL, Machine Learning',1,0,'[DEMO] Works on practical machine-learning projects.'],
  ['Ahmed Rind','Computer Science',2025,'','','Student','Java, Data Structures',0,0,'[DEMO] Recent graduate preparing for software roles.'],
  ['Mehwish Ali','Business Administration',2019,'Product Manager','Finja','Employed','Product Strategy, Agile',1,0,'[DEMO] Product manager who supports early-career professionals.']
];
const jobs = [
  ['[DEMO] Junior Node.js Developer','CodeNest','Karachi','Full-time','Build REST APIs with Express and MySQL. Fresh graduates welcome.'],
  ['[DEMO] Frontend Development Intern','Systems Limited','Lahore','Internship','Three-month internship building responsive web interfaces.'],
  ['[DEMO] Data Analyst','Engro','Karachi','Full-time','Create dashboards and SQL reports for business teams.'],
  ['[DEMO] Remote QA Engineer','10Pearls','Remote','Remote','Test web applications for local and international clients.'],
  ['[DEMO] Machine Learning Intern','TechVista','Remote','Internship','Prepare datasets and evaluate beginner-friendly ML models.'],
  ['[DEMO] UI/UX Designer','Creative Labs','Sukkur','Full-time','Design user flows, wireframes and polished interfaces.'],
  ['[DEMO] Graduate Software Engineer','Arbisoft','Lahore','Full-time','Join a product team and learn modern engineering practices.'],
  ['[DEMO] Cloud Support Associate','CloudBridge','Islamabad','Full-time','Assist with cloud deployments, monitoring and documentation.']
];
const days = (n,h) => { const d=new Date(Date.now()+n*864e5); d.setHours(h,0,0,0); const p=x=>String(x).padStart(2,'0'); return \`\${d.getFullYear()}-\${p(d.getMonth()+1)}-\${p(d.getDate())} \${p(d.getHours())}:00:00\`; };
const events = [
  ['[DEMO] Annual Alumni Reunion','Sukkur IBA Campus','A day of reunions, networking and campus memories.',days(21,17)],
  ['[DEMO] Career Fair & Networking','Main Auditorium','Meet alumni from different industries and share your CV.',days(35,10)],
  ['[DEMO] Tech Talk: Campus to Career','Online (Zoom)','Alumni share practical advice on landing a first technology role.',days(49,19)],
  ['[DEMO] Women in Technology Meetup','Innovation Lab','A networking session focused on career growth and peer support.',days(63,15)],
  ['[DEMO] AI & Data Science Workshop','Computer Lab 2','An introductory hands-on session on data and machine learning.',days(77,11)]
];
const announcements = [
  ['[DEMO] Alumni Reunion registration is open','Register through the Events page and reconnect with your batch.'],
  ['[DEMO] Mentors wanted','Alumni can enable Open to Mentor on their profile to support students.'],
  ['[DEMO] Career opportunities added','Explore the latest sample opportunities on the Jobs page.'],
  ['[DEMO] Community networking week','Connect with alumni, share experiences and grow your professional network.']
];

(async () => {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo seeding is disabled in production.');
  await ensureSchema();

  if (process.argv.includes('--remove')) {
    await db.query('DELETE FROM users WHERE email LIKE ?', [\`%\${EMAIL_DOMAIN}\`]);
    await db.query('DELETE FROM jobs WHERE title LIKE ?', ['[DEMO]%']);
    await db.query('DELETE FROM events WHERE title LIKE ?', ['[DEMO]%']);
    await db.query('DELETE FROM announcements WHERE title LIKE ?', ['[DEMO]%']);
    console.log('Only demo accounts and [DEMO] jobs, events and announcements were removed.');
    await pool.end();
    return;
  }

  const hash = await bcrypt.hash('Demo12345', 10);
  let alumniAdded=0, jobsAdded=0, eventsAdded=0, announcementsAdded=0;
  for (const [name,dept,year,title,company,status,skills,mentor,featured,bio] of people) {
    const email=name.toLowerCase().replace(/ /g,'.')+EMAIL_DOMAIN;
    let [users]=await db.query('SELECT id FROM users WHERE email=?',[email]);
    let userId;
    if (users.length) userId=users[0].id;
    else {
      const [created]=await db.query('INSERT INTO users (email,password_hash) VALUES (?,?)',[email,hash]);
      userId=created.insertId;
    }
    const [profiles]=await db.query('SELECT id FROM alumni WHERE user_id=?',[userId]);
    if (!profiles.length) {
      await db.query(
        \`INSERT INTO alumni (user_id,full_name,department,graduation_year,job_title,company,employment_status,skills,open_to_mentor,featured,bio,degree_program,newsletter)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,'BS',0)\`,
        [userId,name,dept,year,title||null,company||null,status,skills,mentor,featured,bio]
      );
      alumniAdded++;
    }
  }
  for (const [title,company,location,type,description] of jobs) {
    const [found]=await db.query('SELECT id FROM jobs WHERE title=?',[title]);
    if (!found.length) { await db.query('INSERT INTO jobs (title,company,location,job_type,description) VALUES (?,?,?,?,?)',[title,company,location,type,description]); jobsAdded++; }
  }
  for (const [title,location,description,eventDate] of events) {
    const [found]=await db.query('SELECT id FROM events WHERE title=?',[title]);
    if (!found.length) { await db.query('INSERT INTO events (title,location,description,event_date) VALUES (?,?,?,?)',[title,location,description,eventDate]); eventsAdded++; }
  }
  for (const [title,body] of announcements) {
    const [found]=await db.query('SELECT id FROM announcements WHERE title=?',[title]);
    if (!found.length) { await db.query('INSERT INTO announcements (title,body) VALUES (?,?)',[title,body]); announcementsAdded++; }
  }
  console.log(\`Demo seed complete. Added: \${alumniAdded} alumni, \${jobsAdded} jobs, \${eventsAdded} events, \${announcementsAdded} announcements.\`);
  console.log('Demo account password: Demo12345 | Demo emails end with @demo.alumni');
  await pool.end();
})().catch(async error => {
  console.error('Demo seed failed:',error.code||error.message);
  try { await pool.end(); } catch {}
  process.exitCode=1;
});
