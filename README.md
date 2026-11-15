# Alumni Management System (Express + EJS + MySQL)

Ek project jis mein saari labs combine hain.

| Lab | Topic | Project mein kahan hai |
|---|---|---|
| Lab 2 / 4 | CSS (Flexbox navbar, Grid stat cards, profile card, table hover, form focus) | `public/css/style.css`, `views/partials/header.ejs`, `home.ejs`, `profile.ejs` |
| Lab 5 / 6 | MySQL database + Express + HTML -> EJS | `schema.sql`, `db.js`, saari `views/*.ejs` |
| Lab 7 | CRUD + file upload (multer) + PDF | `/alumni` routes in `app.js`, `/events` CRUD |
| Lab 8 | Sessions | `express-session` + MySQL session store in `app.js` |
| Lab 9 | Authentication | signup/login/logout, bcrypt, `requireLogin`, `requireAdmin` (roles admin/alumni) |
| Lab 10 | SMTP | `mailer.js`: welcome email, forgot-password, contact form, event announcement |

## Run locally
1. XAMPP mein MySQL start karo, phpMyAdmin mein `schema.sql` import karo.
2. `.env.example` ko copy karke `.env` banao aur values bharo.
3. Terminal mein:
   ```
   npm install
   npm run create-admin     # pehla admin banata hai (.env ke ADMIN_* se)
   npm start
   ```
4. http://localhost:3000

## Gmail SMTP (Lab 10)
Google Account > Security > 2-Step Verification on karo > "App passwords" se 16-character password banao.
`SMTP_USER` = tumhari Gmail, `SMTP_PASS` = wo app password. Normal Gmail password kaam nahi karta.
Agar SMTP set na ho to app crash nahi hoti, bas console mein "[mail skipped]" likhti hai.

## Roles
- **alumni**: signup, apni profile edit, directory dekhna, events par RSVP
- **admin**: sab alumni edit/delete, event create/edit/delete (naya event banne par newsletter walon ko email), PDF list

## Deploy (Render / Railway + cloud MySQL)
1. Code GitHub par push karo (`.env` push mat karo, `.gitignore` mein hai).
2. Cloud MySQL lo (Railway MySQL, Aiven, freedb waghera), us par `schema.sql` chalao.
3. Hosting par environment variables set karo: `NODE_ENV=production`, `APP_URL` (live URL), `SESSION_SECRET`, `DB_*`, `SMTP_*`, `ADMIN_EMAIL`. Cloud DB SSL maange to `DB_SSL=true`.
4. Build command `npm install`, start command `npm start`. Phir ek baar `npm run create-admin`.
5. Note: kuch free hostings restart par uploads mita deti hain aur kuch SMTP ports block karti hain.
