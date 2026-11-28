# AlumniConnect - Alumni Management System (Express + EJS + MySQL)

Web Engineering project: ek hi project mein saari labs combine hain, aur ab top alumni platforms
(Almabase, Hivebrite, PeopleGrove, 360Alumni) jaisi features bhi.

## Features
- **Home:** auto-playing hero slider (admin ki announcements), animated counters, success stories carousel, events, jobs, dark mode
- **Directory:** search + filters (department, batch, status, mentors), Cards/Table view, pagination
- **Mentorship:** "Open to mentor" flag + mentorship request email (SMTP)
- **Job board:** alumni jobs post/edit/delete karte hain, search + type filter
- **Events:** CRUD + RSVP + newsletter email
- **Admin dashboard:** Chart.js analytics, CSV export, PDF list, announcements CRUD, "Feature in success stories"
- **Security:** bcrypt, MySQL sessions, roles (admin/alumni), password reset by email

## Lab mapping
| Lab | Topic | Kahan |
|---|---|---|
| 2 / 4 | CSS (Flexbox, Grid, cards, hover/focus) | `public/css/style.css`, views |
| 5 / 6 | MySQL + Express + EJS | `schema.sql`, `db.js`, `views/*.ejs` |
| 7 | CRUD + uploads + PDF | `/alumni`, `/jobs`, `/events`, `/admin/announcements` routes in `app.js` |
| 8 | Sessions | `express-session` + MySQL store in `app.js` |
| 9 | Authentication | signup/login/logout, bcrypt, `requireLogin`, `requireAdmin` |
| 10 | SMTP | `mailer.js`: welcome, reset password, contact, event announcement, mentorship request |

## Run locally
1. XAMPP mein MySQL start karo, `schema.sql` import karo (naye database par).
   Purana database hai to bas app chalao: `migrate.js` naye tables/columns khud bana deta hai.
2. `.env.example` ko `.env` banao aur values bharo.
3. ```
   npm install
   npm run create-admin
   npm run seed:demo
   npm start
   ```
4. http://localhost:3000

### Demo showcase data
Run `npm run seed:demo` after configuring `.env` and importing/creating the database. It safely adds clearly labelled `[DEMO]` jobs, events and announcements, plus fictional alumni accounts using `@demo.alumni` email addresses. It is disabled when `NODE_ENV=production`. Demo account password: `Demo12345`. To remove only the demo accounts and `[DEMO]` jobs/events/announcements, run `npm run seed:demo -- --remove`.

## Gmail SMTP
Google Account > Security > 2-Step Verification > App passwords. `SMTP_PASS` mein wohi 16-character password.
SMTP set na ho to app crash nahi hoti, console mein "[mail skipped]" likhti hai.

## Deploy (Render / Railway + cloud MySQL)
1. GitHub par push karo (`.env` kabhi push mat karo).
2. Cloud MySQL banao, `schema.sql` chalao.
3. Environment variables: `NODE_ENV=production`, `APP_URL`, `SESSION_SECRET`, `DB_*`, `SMTP_*`, `ADMIN_EMAIL`.
4. Build `npm install`, start `npm start`, phir ek baar `npm run create-admin`.
