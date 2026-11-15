require('dotenv').config();
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const bcrypt = require('bcryptjs');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { pool, db } = require('./db');
const { sendMail } = require('./mailer');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;
const isProd = process.env.NODE_ENV === 'production';

// ================= Express + EJS (Lab 6) =================
app.set('view engine', 'ejs');
app.set('trust proxy', 1); // needed on Render/Railway so secure cookies work behind their proxy
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ================= Sessions (Lab 8) =================
// Sessions are stored in MySQL (table "sessions" is created automatically) so they survive restarts.
app.use(
  session({
    name: 'alumni.sid',
    secret: process.env.SESSION_SECRET || 'dev-only-secret',
    resave: false,
    saveUninitialized: false,
    store: new MySQLStore({}, pool),
    cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 1000 * 60 * 60 * 2 },
  })
);

// Make user + flash message + helpers available in every EJS file
const fmtDate = (s) =>
  s ? new Date(String(s).replace(' ', 'T')).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '';
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  res.locals.title = 'Alumni Hub';
  res.locals.fmtDate = fmtDate;
  res.locals.path = req.path;
  delete req.session.flash;
  next();
});
const flash = (req, type, msg) => (req.session.flash = { type, msg });

// ================= Auth middleware (Lab 9) =================
const requireLogin = (req, res, next) => {
  if (req.session.user) return next();
  req.session.returnTo = req.originalUrl;
  flash(req, 'error', 'Please log in first.');
  res.redirect('/login');
};
const requireAdmin = (req, res, next) =>
  req.session.user?.role === 'admin' ? next() : res.status(403).render('error', { message: 'Admins only.' });

// Regenerate the session on login (prevents session fixation) then store the user in it
const startSession = (req, user) =>
  new Promise((resolve, reject) =>
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = { id: user.id, name: user.full_name || user.email, email: user.email, role: user.role };
      req.session.save((err2) => (err2 ? reject(err2) : resolve()));
    })
  );

// ================= Uploads (Lab 7) =================
const uploadDir = path.join(__dirname, 'public', 'uploads');
const documentDir = path.join(uploadDir, 'documents');
fs.mkdirSync(documentDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, file.fieldname === 'profile_image' ? uploadDir : documentDir),
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === 'profile_image' && !['.jpg', '.jpeg', '.png', '.gif'].includes(ext))
      return cb(new Error('Profile image must be JPG, PNG or GIF.'));
    if (file.fieldname === 'resume' && !['.pdf', '.doc', '.docx'].includes(ext))
      return cb(new Error('Resume must be PDF, DOC or DOCX.'));
    cb(null, true);
  },
}).fields([{ name: 'profile_image', maxCount: 1 }, { name: 'resume', maxCount: 1 }]);

const removeFile = (name, isDoc = false) => {
  if (!name) return;
  const p = path.join(isDoc ? documentDir : uploadDir, path.basename(name));
  if (fs.existsSync(p)) fs.unlinkSync(p);
};

const OPTIONS = {
  departments: ['Computer Science', 'Information Technology', 'Software Engineering', 'Electrical Engineering', 'Business Administration'],
  years: Array.from({ length: 12 }, (_, i) => 2026 - i),
  statuses: ['Student', 'Employed', 'Self Employed', 'Unemployed'],
  skills: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'PHP', 'Python', 'MySQL'],
};

// ================= Home / dashboard =================
app.get('/', async (req, res) => {
  const [[stats]] = await db.query(`SELECT
      (SELECT COUNT(*) FROM alumni) AS total,
      (SELECT COUNT(*) FROM alumni WHERE employment_status IN ('Employed','Self Employed')) AS employed,
      (SELECT COUNT(*) FROM events WHERE event_date >= NOW()) AS upcoming,
      (SELECT COUNT(DISTINCT department) FROM alumni WHERE department IS NOT NULL AND department <> '') AS departments`);
  let recent = [];
  if (req.session.user)
    [recent] = await db.query('SELECT id, full_name, graduation_year, department FROM alumni ORDER BY id DESC LIMIT 5');
  const [events] = await db.query('SELECT * FROM events WHERE event_date >= NOW() ORDER BY event_date LIMIT 3');
  res.render('home', { title: 'Dashboard', stats, recent, events });
});

// ================= Signup / Login / Logout (Lab 9) =================
app.get('/signup', (req, res) => (req.session.user ? res.redirect('/') : res.render('signup', { title: 'Sign up', error: null, form: {} })));
app.post('/signup', async (req, res) => {
  const full_name = (req.body.full_name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const { password = '', confirm_password = '' } = req.body;
  const fail = (error) => res.status(400).render('signup', { title: 'Sign up', error, form: { full_name, email } });

  if (!full_name || !email || !password) return fail('All fields are required.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail('Enter a valid email address.');
  if (password.length < 8) return fail('Password must be at least 8 characters.');
  if (password !== confirm_password) return fail('Passwords do not match.');
  const [dup] = await db.query('SELECT id FROM users WHERE email=?', [email]);
  if (dup.length) return fail('An account with this email already exists.');

  const hash = await bcrypt.hash(password, 12);
  const conn = await db.getConnection();
  let userId, alumniId;
  try {
    await conn.beginTransaction(); // both inserts succeed or neither does
    const [u] = await conn.query('INSERT INTO users (email, password_hash) VALUES (?,?)', [email, hash]);
    const [a] = await conn.query('INSERT INTO alumni (user_id, full_name) VALUES (?,?)', [u.insertId, full_name]);
    await conn.commit();
    userId = u.insertId;
    alumniId = a.insertId;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  // Lab 10: welcome email (runs in background, never blocks signup)
  sendMail({
    to: email,
    subject: 'Welcome to Alumni Hub',
    text: `Hi ${full_name},\n\nYour alumni account has been created. Log in and complete your profile: ${APP_URL}/login\n\nAlumni Hub`,
  });

  await startSession(req, { id: userId, full_name, email, role: 'alumni' });
  flash(req, 'success', 'Account created! Please complete your profile.');
  res.redirect(`/alumni/${alumniId}/edit`);
});

app.get('/login', (req, res) => (req.session.user ? res.redirect('/') : res.render('login', { title: 'Login', error: null, email: '' })));
app.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';
  const [rows] = await db.query(
    'SELECT u.id, u.email, u.password_hash, u.role, a.full_name FROM users u LEFT JOIN alumni a ON a.user_id = u.id WHERE u.email=? LIMIT 1',
    [email]
  );
  if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash)))
    return res.status(401).render('login', { title: 'Login', error: 'Invalid email or password.', email });
  const returnTo = req.session.returnTo; // read before regenerate() wipes the old session
  await startSession(req, rows[0]);
  res.redirect(returnTo && returnTo.startsWith('/') ? returnTo : '/');
});

app.post('/logout', (req, res, next) =>
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('alumni.sid');
    res.redirect('/login');
  })
);

// ================= Forgot / reset password by email (Lab 10) =================
app.get('/forgot', (req, res) => res.render('forgot', { title: 'Forgot password', sent: false }));
app.post('/forgot', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const [rows] = await db.query('SELECT id FROM users WHERE email=?', [email]);
  if (rows.length) {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex'); // only the hash is stored
    await db.query('UPDATE users SET reset_token_hash=?, reset_expires=DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE id=?', [tokenHash, rows[0].id]);
    sendMail({
      to: email,
      subject: 'Reset your Alumni Hub password',
      text: `Use this link within 1 hour to set a new password:\n${APP_URL}/reset/${token}\n\nIf you did not ask for this, ignore this email.`,
    });
  }
  res.render('forgot', { title: 'Forgot password', sent: true }); // same message whether or not the email exists
});

const findResetUser = async (token) => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const [rows] = await db.query('SELECT id FROM users WHERE reset_token_hash=? AND reset_expires > NOW()', [tokenHash]);
  return rows[0];
};
app.get('/reset/:token', async (req, res) => {
  if (!(await findResetUser(req.params.token))) return res.status(400).render('error', { message: 'This reset link is invalid or expired.' });
  res.render('reset', { title: 'Reset password', error: null });
});
app.post('/reset/:token', async (req, res) => {
  const user = await findResetUser(req.params.token);
  if (!user) return res.status(400).render('error', { message: 'This reset link is invalid or expired.' });
  const { password = '', confirm_password = '' } = req.body;
  if (password.length < 8 || password !== confirm_password)
    return res.status(400).render('reset', { title: 'Reset password', error: 'Passwords must match and be at least 8 characters.' });
  await db.query('UPDATE users SET password_hash=?, reset_token_hash=NULL, reset_expires=NULL WHERE id=?', [await bcrypt.hash(password, 12), user.id]);
  flash(req, 'success', 'Password updated. You can log in now.');
  res.redirect('/login');
});

// ================= Contact form -> email to admin (Lab 10) =================
app.get('/contact', (req, res) => res.render('contact', { title: 'Contact', error: null }));
app.post('/contact', async (req, res) => {
  const { name = '', email = '', subject = '', message = '' } = req.body;
  if (!name.trim() || !email.trim() || !subject.trim() || !message.trim())
    return res.status(400).render('contact', { title: 'Contact', error: 'All fields are required.' });
  // replyTo = visitor's email. (Gmail ignores a custom "from", so we use replyTo instead.)
  const ok = await sendMail({
    to: process.env.ADMIN_EMAIL || process.env.SMTP_USER,
    replyTo: email,
    subject: `[Contact] ${subject}`,
    text: `From: ${name} <${email}>\n\n${message}`,
  });
  flash(req, ok ? 'success' : 'error', ok ? 'Message sent. Thank you!' : 'Could not send the message right now.');
  res.redirect('/contact');
});

// ================= EVERYTHING BELOW NEEDS LOGIN =================
app.use(requireLogin);

// ---------- Alumni: READ (directory + search) (Lab 7) ----------
app.get('/alumni', async (req, res) => {
  const q = (req.query.q || '').trim();
  const like = `%${q}%`;
  const [alumni] = await db.query(
    `SELECT a.*, u.email FROM alumni a JOIN users u ON u.id = a.user_id
     WHERE a.full_name LIKE ? OR u.email LIKE ? OR a.department LIKE ? OR a.company LIKE ?
     ORDER BY a.id DESC`,
    [like, like, like, like]
  );
  res.render('directory', { title: 'Alumni Directory', alumni, q });
});



// ---------- Alumni: CREATE (admin adds an alumni directly) ----------
app.get('/alumni/new', requireAdmin, (req, res) =>
  res.render('profile-form', { title: 'Add alumni', a: { full_name: '', email: '' }, opts: OPTIONS, isNew: true })
);
app.post('/alumni/new', requireAdmin, (req, res, next) =>
  upload(req, res, async (uploadErr) => {
    try {
      if (uploadErr) return res.status(400).render('error', { message: uploadErr.message });
      const d = req.body;
      const name = (d.full_name || '').trim();
      const email = (d.email || '').trim().toLowerCase();
      const cleanup = () => { removeFile(req.files?.profile_image?.[0]?.filename); removeFile(req.files?.resume?.[0]?.filename, true); };
      if (!name || !/^\S+@\S+\.\S+$/.test(email) || (d.password || '').length < 8) {
        cleanup();
        return res.status(400).render('error', { message: 'Name, a valid email and a password of at least 8 characters are required.' });
      }
      const [dup] = await db.query('SELECT id FROM users WHERE email=?', [email]);
      if (dup.length) { cleanup(); return res.status(400).render('error', { message: 'This email is already registered.' }); }

      const hash = await bcrypt.hash(d.password, 12);
      const skills = Array.isArray(d.skills) ? d.skills.join(', ') : d.skills || '';
      const conn = await db.getConnection();
      let alumniId;
      try {
        await conn.beginTransaction();
        const [u] = await conn.query('INSERT INTO users (email, password_hash) VALUES (?,?)', [email, hash]);
        const [a] = await conn.query(
          `INSERT INTO alumni (user_id, full_name, phone, dob, gender, department, graduation_year, cgpa, degree_program,
           employment_status, company, job_title, skills, contact_preference, linkedin, bio, newsletter, profile_image, resume)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [u.insertId, name, d.phone || null, d.dob || null, d.gender || null, d.department || null, d.graduation_year || null,
           d.cgpa || null, d.degree_program || null, d.employment_status || null, d.company || null, d.job_title || null,
           skills, d.contact_preference || null, d.linkedin || null, d.bio || null, d.newsletter ? 1 : 0,
           req.files?.profile_image?.[0]?.filename || null, req.files?.resume?.[0]?.filename || null]
        );
        await conn.commit();
        alumniId = a.insertId;
      } catch (e) { await conn.rollback(); cleanup(); throw e; } finally { conn.release(); }

      sendMail({ to: email, subject: 'Your Alumni Hub account', text: `Hi ${name},\n\nAn administrator created an alumni account for you.\nLogin: ${APP_URL}/login\nEmail: ${email}\n\nPlease use "Forgot password" to set your own password.` });
      flash(req, 'success', 'Alumni added.');
      res.redirect(`/alumni/${alumniId}`);
    } catch (e) { next(e); }
  })
);

// PDF of the full list (admin) - must be declared before /alumni/:id
app.get('/alumni/pdf', requireAdmin, async (req, res) => {
  const [rows] = await db.query(
    'SELECT a.id, a.full_name, u.email, a.department, a.graduation_year, a.employment_status FROM alumni a JOIN users u ON u.id=a.user_id ORDER BY a.id DESC'
  );
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="alumni-list.pdf"');
  doc.pipe(res);
  doc.fontSize(20).text('ALUMNI LIST', { align: 'center' });
  let y = 90;
  const cols = [['ID', 40], ['Name', 75], ['Email', 220], ['Department', 345], ['Year', 460], ['Status', 495]];
  doc.fontSize(9).font('Helvetica-Bold');
  cols.forEach(([t, x]) => doc.text(t, x, y));
  doc.font('Helvetica');
  y += 25;
  rows.forEach((a) => {
    if (y > 760) { doc.addPage(); y = 50; }
    [String(a.id), a.full_name, a.email, a.department || '', String(a.graduation_year || ''), a.employment_status || ''].forEach((t, i) =>
      doc.text(t, cols[i][1], y, { width: (cols[i + 1]?.[1] || 560) - cols[i][1] - 5, ellipsis: true, lineBreak: false })
    );
    y += 20;
  });
  doc.end();
});

const getAlumni = async (id) => {
  const [rows] = await db.query('SELECT a.*, u.email FROM alumni a JOIN users u ON u.id = a.user_id WHERE a.id=?', [id]);
  return rows[0];
};
const canEdit = (req, a) => req.session.user.role === 'admin' || a.user_id === req.session.user.id;

app.get('/alumni/:id', async (req, res) => {
  const a = await getAlumni(req.params.id);
  if (!a) return res.status(404).render('error', { message: 'Alumni not found.' });
  res.render('profile', { title: a.full_name, a, canEdit: canEdit(req, a) });
});

// ---------- Alumni: UPDATE ----------
app.get('/alumni/:id/edit', async (req, res) => {
  const a = await getAlumni(req.params.id);
  if (!a) return res.status(404).render('error', { message: 'Alumni not found.' });
  if (!canEdit(req, a)) return res.status(403).render('error', { message: 'You can only edit your own profile.' });
  res.render('profile-form', { title: 'Edit profile', a, opts: OPTIONS });
});
app.post('/alumni/:id/edit', (req, res, next) =>
  upload(req, res, async (uploadErr) => {
    try {
      if (uploadErr) return res.status(400).render('error', { message: uploadErr.message });
      const old = await getAlumni(req.params.id);
      if (!old) return res.status(404).render('error', { message: 'Alumni not found.' });
      if (!canEdit(req, old)) return res.status(403).render('error', { message: 'You can only edit your own profile.' });
      const d = req.body;
      if (!(d.full_name || '').trim()) return res.status(400).render('error', { message: 'Full name is required.' });

      let image = old.profile_image, resume = old.resume;
      if (req.files?.profile_image?.[0]) { removeFile(image); image = req.files.profile_image[0].filename; }
      if (req.files?.resume?.[0]) { removeFile(resume, true); resume = req.files.resume[0].filename; }
      const skills = Array.isArray(d.skills) ? d.skills.join(', ') : d.skills || '';

      await db.query(
        `UPDATE alumni SET full_name=?, phone=?, dob=?, gender=?, department=?, graduation_year=?, cgpa=?, degree_program=?,
         employment_status=?, company=?, job_title=?, skills=?, contact_preference=?, linkedin=?, bio=?, newsletter=?,
         profile_image=?, resume=? WHERE id=?`,
        [d.full_name.trim(), d.phone || null, d.dob || null, d.gender || null, d.department || null, d.graduation_year || null,
         d.cgpa || null, d.degree_program || null, d.employment_status || null, d.company || null, d.job_title || null,
         skills, d.contact_preference || null, d.linkedin || null, d.bio || null, d.newsletter ? 1 : 0, image, resume, old.id]
      );
      if (old.user_id === req.session.user.id) req.session.user.name = d.full_name.trim();
      flash(req, 'success', 'Profile saved.');
      res.redirect(`/alumni/${old.id}`);
    } catch (e) { next(e); }
  })
);

// ---------- Alumni: DELETE (admin only) ----------
app.post('/alumni/:id/delete', requireAdmin, async (req, res) => {
  const a = await getAlumni(req.params.id);
  if (!a) return res.status(404).render('error', { message: 'Alumni not found.' });
  if (a.user_id === req.session.user.id) return res.status(400).render('error', { message: 'You cannot delete your own account.' });
  await db.query('DELETE FROM users WHERE id=?', [a.user_id]); // ON DELETE CASCADE removes profile + RSVPs
  removeFile(a.profile_image);
  removeFile(a.resume, true);
  flash(req, 'success', 'Alumni deleted.');
  res.redirect('/alumni');
});

// ---------- Alumni: PDF of one profile ----------
app.get('/alumni/:id/pdf', async (req, res) => {
  const a = await getAlumni(req.params.id);
  if (!a) return res.status(404).render('error', { message: 'Alumni not found.' });
  const doc = new PDFDocument({ margin: 45 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="alumni-${a.id}.pdf"`);
  doc.pipe(res);
  doc.fontSize(22).text('ALUMNI PROFILE', { align: 'center' }).moveDown();
  if (a.profile_image) {
    const p = path.join(uploadDir, path.basename(a.profile_image));
    if (fs.existsSync(p)) try { doc.image(p, 420, 80, { width: 110, height: 110 }); } catch {}
  }
  let y = 90;
  [['Name', a.full_name], ['Email', a.email], ['Phone', a.phone], ['Department', a.department], ['Graduation Year', a.graduation_year],
   ['CGPA', a.cgpa], ['Degree', a.degree_program], ['Employment', a.employment_status], ['Company', a.company],
   ['Job Title', a.job_title], ['Skills', a.skills], ['LinkedIn', a.linkedin], ['Bio', a.bio]].forEach(([k, v]) => {
    doc.fontSize(11).font('Helvetica-Bold').text(`${k}:`, 50, y, { continued: true });
    doc.font('Helvetica').text(` ${v ?? ''}`, { width: 340 });
    y = Math.max(y + 24, doc.y + 6);
    if (y > 740) { doc.addPage(); y = 50; }
  });
  doc.end();
});

// ================= Events: CRUD + RSVP =================
app.get('/events', async (req, res) => {
  const [events] = await db.query(
    `SELECT e.*, (SELECT COUNT(*) FROM event_rsvps r WHERE r.event_id=e.id) AS going,
            EXISTS(SELECT 1 FROM event_rsvps r WHERE r.event_id=e.id AND r.user_id=?) AS joined
     FROM events e ORDER BY e.event_date DESC`,
    [req.session.user.id]
  );
  res.render('events', { title: 'Events', events });
});
app.get('/events/new', requireAdmin, (req, res) => res.render('event-form', { title: 'New event', e: null }));
app.post('/events', requireAdmin, async (req, res) => {
  const { title = '', description = '', location = '', event_date = '' } = req.body;
  if (!title.trim() || !event_date) return res.status(400).render('error', { message: 'Title and date are required.' });
  await db.query('INSERT INTO events (title, description, location, event_date, created_by) VALUES (?,?,?,?,?)',
    [title.trim(), description, location, event_date, req.session.user.id]);
  // Lab 10: announce the event by email to everyone subscribed to the newsletter
  const [subs] = await db.query('SELECT u.email FROM users u JOIN alumni a ON a.user_id=u.id WHERE a.newsletter=1');
  if (subs.length)
    sendMail({
      to: process.env.SMTP_USER,
      bcc: subs.map((s) => s.email),
      subject: `New alumni event: ${title.trim()}`,
      text: `${title.trim()}\nWhen: ${fmtDate(event_date)}\nWhere: ${location || 'TBA'}\n\n${description}\n\nRSVP: ${APP_URL}/events`,
    });
  flash(req, 'success', `Event created. ${subs.length} subscriber(s) notified by email.`);
  res.redirect('/events');
});
app.get('/events/:id/edit', requireAdmin, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM events WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).render('error', { message: 'Event not found.' });
  res.render('event-form', { title: 'Edit event', e: rows[0] });
});
app.post('/events/:id/edit', requireAdmin, async (req, res) => {
  const { title = '', description = '', location = '', event_date = '' } = req.body;
  if (!title.trim() || !event_date) return res.status(400).render('error', { message: 'Title and date are required.' });
  await db.query('UPDATE events SET title=?, description=?, location=?, event_date=? WHERE id=?', [title.trim(), description, location, event_date, req.params.id]);
  flash(req, 'success', 'Event updated.');
  res.redirect('/events');
});
app.post('/events/:id/delete', requireAdmin, async (req, res) => {
  await db.query('DELETE FROM events WHERE id=?', [req.params.id]);
  flash(req, 'success', 'Event deleted.');
  res.redirect('/events');
});
app.post('/events/:id/rsvp', async (req, res) => {
  const [r] = await db.query('DELETE FROM event_rsvps WHERE event_id=? AND user_id=?', [req.params.id, req.session.user.id]);
  if (!r.affectedRows) await db.query('INSERT INTO event_rsvps (event_id, user_id) VALUES (?,?)', [req.params.id, req.session.user.id]);
  res.redirect('/events');
});

// ================= Errors =================
app.use((req, res) => res.status(404).render('error', { message: 'Page not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { message: 'Something went wrong on the server.' });
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
