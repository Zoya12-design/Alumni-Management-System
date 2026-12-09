# Contributing to AlumniConnect

Thank you for your interest in improving AlumniConnect.

## Development setup

1. Install Node.js 18 or later and MySQL.
2. Clone the repository:
   ```bash
   git clone https://github.com/Zoya12-design/Alumni-Management-System.git
   cd Alumni-Management-System
   ```
3. Install project dependencies:
   ```bash
   npm install
   ```
4. Create a local `.env` file based on `.env.example` and configure your database and session settings.
5. Start MySQL, prepare the database using the project schema and migration instructions in the README, then run the application:
   ```bash
   npm start
   ```

## Branch workflow

- Create feature branches from the branch you intend to update.
- Use descriptive names, such as `feat/alumni-search`, `fix/session-handling`, or `docs/setup-guide`.
- Keep changes focused and avoid committing generated files, local uploads, or environment files.
- Never commit passwords, API keys, SMTP credentials, database credentials, or session secrets.

## Before opening a pull request

- Test the affected functionality locally.
- Check that the application starts without errors.
- Verify database changes against a development database.
- Update the README when setup steps, configuration, or user-facing features change.
- Describe what changed and how it was tested in the pull request.

## Suggested quality checklist

- [ ] Existing authentication and role permissions still work.
- [ ] User input is validated on the server.
- [ ] Database queries use safe parameterized inputs.
- [ ] Errors are handled without exposing secrets or sensitive data.
- [ ] Pages remain usable on mobile and desktop.
- [ ] New configuration values are documented without including real secrets.

## Project direction

AlumniConnect aims to make alumni engagement useful and accessible through alumni profiles, mentorship, job opportunities, events, announcements, and community communication. Contributions should preserve a clear, secure, and consistent experience for alumni and administrators.
