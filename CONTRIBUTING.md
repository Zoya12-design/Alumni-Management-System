# Contributing to AlumniConnect

Thank you for helping improve AlumniConnect, an alumni engagement and management platform.

## Getting started

1. Install Node.js 18 or later and MySQL.
2. Clone this repository and run `npm install`.
3. Create a local `.env` file using `.env.example` as a guide. Never commit real credentials or secrets.
4. Start MySQL, prepare the development database using the project setup instructions, and run `npm start`.

## Development workflow

- Create a focused branch for each feature or bug fix (for example, `feat/alumni-search` or `fix/login-validation`).
- Keep commits small and use clear commit messages.
- Do not commit `.env` files, passwords, API keys, database dumps containing personal data, or generated dependencies.
- Test the affected pages and flows before opening a pull request.

## Pull request checklist

- [ ] Explain the problem and the change.
- [ ] Describe how the change was tested.
- [ ] Check authentication and role-based permissions where relevant.
- [ ] Validate user input on the server and use parameterized database queries.
- [ ] Update documentation when setup or behavior changes.
- [ ] Check desktop and mobile layouts.

## Contribution areas

Useful areas include alumni profiles, mentorship, job opportunities, events, announcements, administration, accessibility, security, and responsive UI improvements.
