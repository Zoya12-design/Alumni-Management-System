# AlumniConnect — Alumni Management System

A web-based alumni engagement platform built as a Web Engineering project. AlumniConnect helps graduates stay connected with their university community, discover career opportunities, participate in events, and support current students through mentorship.

## Features

- **Alumni directory:** Browse, search, and filter alumni by department, graduation year, employment status, and mentorship availability.
- **Alumni profiles:** Maintain professional details, skills, biography, and career information.
- **Mentorship:** Alumni can mark themselves as open to mentoring and receive mentorship requests.
- **Job board:** Create, browse, search, and manage career opportunities.
- **Events and RSVP:** Publish events, view upcoming activities, and register attendance.
- **Announcements:** Share university and alumni-community updates.
- **Admin dashboard:** Manage platform content and view analytics, with CSV/PDF export support.
- **Authentication and access control:** Login, registration, password hashing, session management, and role-based access for alumni and administrators.
- **Responsive interface:** EJS-rendered pages with CSS layouts, interactive components, and dark-mode support.

## Tech stack

| Area | Technologies |
|---|---|
| Backend | Node.js, Express.js |
| Frontend | EJS, JavaScript, HTML5, CSS3 |
| Database | MySQL |
| Authentication | express-session, MySQL session store, bcryptjs |
| Other tools | Multer, Nodemailer, PDFKit, Chart.js |

## Getting started

### Prerequisites

- Node.js 18 or later
- MySQL (XAMPP can be used for local development)
- npm

### Installation

1. Clone the repository and open its project directory.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local `.env` file using `.env.example` as a guide. Configure your MySQL connection and application/session settings. Never commit your real `.env` file or credentials.
4. Start MySQL and create the database. For a new database, import `schema.sql`. The project migration script can create/update the additional application tables and columns.
5. Create an administrator account:

   ```bash
   npm run create-admin
   ```

6. (Optional) Add sample showcase records:

   ```bash
   npm run seed:demo
   ```

7. Start the application:

   ```bash
   npm start
   ```

8. Open [http://localhost:3000](http://localhost:3000).

## Demo data

The demo seeder creates fictional alumni accounts and clearly labelled `[DEMO]` sample jobs, events, and announcements. It is intended for local presentations and development—not production use—and refuses to run when `NODE_ENV=production`.

- Demo account password: `Demo12345`
- Demo account email addresses end with: `@demo.alumni`
- Run the seeder again safely to add any missing demo records.
- To remove only the demo accounts and records labelled `[DEMO]`:

  ```bash
  npm run seed:demo -- --remove
  ```

Do not use the shared demo password for real accounts.

## Environment configuration

Configure the values required by your local setup in `.env`, including database connection details, session secret, application URL, and optional SMTP settings. Keep secrets private and out of version control. Email-related features require valid SMTP configuration.

## Project structure

```text
.
├── app.js
├── db.js
├── migrate.js
├── schema.sql
├── scripts/
│   ├── create-admin.js
│   └── seed-demo.js
├── public/
│   └── css/
└── views/
    └── *.ejs
```

## Deployment notes

For deployment, use a managed Node.js host and a cloud MySQL database. Set production environment variables in the hosting provider's secret/environment settings, run the required database schema/migrations, and create the administrator account securely. Do not run the demo seeder in production.

## Project

**Repository:** [Zoya12-design/Alumni-Management-System](https://github.com/Zoya12-design/Alumni-Management-System)

