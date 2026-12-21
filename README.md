# AlumniConnect

A full-stack alumni networking and management platform built with **Node.js, Express 5, EJS, and MySQL**. It brings alumni profiles, career opportunities, events, mentorship, and administration into one place.

## Core features

- **Alumni directory** — searchable profiles with department, graduation-year, employment, mentorship, company, and skill filters; card/table views and pagination.
- **Profiles** — alumni can manage professional details, skills, biography, profile photo, and resume.
- **AI mentorship matching** — recommend real, opted-in alumni mentors from a student's career goals, skills, and preferred industry; validate AI recommendations against database records and provide a transparent skills-based fallback.
- **Mentorship workflow** — persist requests in MySQL, prevent duplicate pending requests to the same mentor, and let mentors accept, decline, or complete requests from their inbox.
- **Job board** — create, edit, delete, search, and filter alumni-posted opportunities.
- **Events** — event management, RSVP, and email announcements.
- **Announcements and stories** — admin-managed announcements and featured alumni success stories.
- **Admin dashboard** — platform analytics, department/year/employment charts, mentorship-request totals and status chart, CSV export, PDF reports, and administrative CRUD tools.
- **Authentication** — bcrypt password hashing, role-based access (admin/alumni), MySQL-backed sessions, and email password reset.
- **Responsive interface** — EJS views, custom CSS, interactive JavaScript, and dark mode.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Server | Node.js, Express 5 |
| Views | EJS, HTML, CSS, JavaScript |
| Database | MySQL / MariaDB, mysql2 |
| Authentication | express-session, express-mysql-session, bcryptjs |
| Email | Nodemailer (Gmail SMTP supported) |
| Uploads and reports | Multer, PDFKit |
| Analytics | Chart.js |

## Project structure

```text
.
├── app.js                 # Express routes, authentication, sessions
├── db.js                  # MySQL connection pool
├── migrate.js             # Schema updates for existing databases
├── mentorship-matcher.js  # LLM-backed mentor ranking + safe fallback
├── schema.sql             # Initial database schema
├── mailer.js              # Email delivery
├── scripts/
│   ├── create-admin.js    # Create or promote an admin account
│   └── seed-demo.js       # Add/remove presentation data
├── public/
│   ├── css/style.css
│   ├── js/main.js
│   └── uploads/
├── views/                 # EJS pages and shared partials (including mentorship inbox)
├── docs/                  # Project planning and roadmap
├── .env.example
└── package.json
```

## Run locally

### 1. Requirements

- Node.js 18 or later
- MySQL or MariaDB (XAMPP is suitable)
- npm

### 2. Create the database

Start MySQL in XAMPP, then create a database named `alumni_ams` in phpMyAdmin. Import `schema.sql` into it.

### 3. Configure environment variables

Copy `.env.example` to `.env` and update the database settings:

```env
PORT=3000
NODE_ENV=development
APP_URL=http://localhost:3000
SESSION_SECRET=replace-with-a-long-random-secret

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=alumni_ams
DB_SSL=false

# Optional AI mentorship matching (OpenAI-compatible API; OpenRouter default)
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=your-provider-api-key
LLM_MODEL=your-provider-model-id
```

Set `ADMIN_EMAIL`, `ADMIN_NAME`, and a strong `ADMIN_PASSWORD` for the initial administrator. Configure `SMTP_*` values only if you want email features enabled. To enable LLM mentorship matching, set `LLM_API_KEY` and `LLM_MODEL` for an OpenAI-compatible provider (OpenRouter is the default base URL). Without these values, the page uses a transparent skills-based fallback. Never commit your real API key.

### 4. Install and start

```bash
npm install
npm run create-admin
npm start
``

Open [http://localhost:3000](http://localhost:3000).

For an existing database, the application runs the migration helper during startup to add supported schema changes.

## Demo data

To populate the platform with sample alumni, jobs, events, and announcements:

```bash
npm run seed:demo
```

The demo alumni accounts use the password `Demo12345`. Their email addresses follow the pattern `firstname.lastname@demo.alumni` (for example, `ayesha.khan@demo.alumni`).

To remove the demo records:

```bash
npm run seed:demo:remove
```

Only use these predictable demo credentials in a local/demo environment. Never use them for real accounts or production.

## AI mentorship matching

Students can submit a career goal, skills they want to develop, and a preferred industry. The server retrieves only alumni who opted into mentoring and asks the configured LLM to rank those real records. Returned IDs are validated against the candidate list, so the model cannot create fictional mentors. The LLM receives professional profile fields only; email addresses and phone numbers are not included. If the provider is unconfigured or unavailable, the app clearly labels and uses a skills-based fallback.

Mentorship requests are stored in `mentorship_requests`. Mentors can review incoming requests at `/mentorship/requests` and accept, decline, or mark accepted requests as completed.

## Email configuration

For Gmail, enable 2-Step Verification and create a Google App Password. Put the generated password in `SMTP_PASS`; do not use your normal Gmail password. If SMTP is not configured, email delivery is skipped and the app logs a message rather than requiring email to run locally.

## Deployment notes

1. Provision a managed MySQL database and import `schema.sql`.
2. Configure the environment variables from `.env.example` in the hosting provider.
3. Use `npm install` as the install command and `npm start` as the start command.
4. Set `NODE_ENV=production`, a strong `SESSION_SECRET`, the production `APP_URL`, and the correct `DB_*` values.
5. Run `npm run create-admin` once after the database is ready.

The application writes uploaded files to `public/uploads`. Use a host with persistent file storage or move uploads to object storage before deploying to an ephemeral/serverless environment. Keep `.env`, credentials, and real user data out of Git.

## Academic lab coverage

| Lab | Topic | Main implementation |
| --- | --- | --- |
| 2 / 4 | CSS, Flexbox, Grid, responsive cards | `public/css/style.css`, EJS views |
| 5 / 6 | MySQL, Express, EJS | `schema.sql`, `db.js`, `views/` |
| 7 | CRUD, file uploads, PDF | `app.js`, `public/uploads/` |
| 8 | Sessions | `express-session`, MySQL session store |
| 9 | Authentication and authorization | bcrypt, login middleware, role checks |
| 10 | SMTP | `mailer.js` and email workflows |

## Security reminders

- Never commit `.env` or real credentials.
- Use a long, unique `SESSION_SECRET` in production.
- Set a strong administrator password and disable demo accounts in production.
- Use HTTPS in production and restrict database access to trusted hosts.

---

Built as a Web Engineering project to strengthen alumni connections and career networking.
