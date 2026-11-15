// Lab 10: SMTP email with Nodemailer (Gmail App Password)
const nodemailer = require('nodemailer');

const configured = process.env.SMTP_USER && process.env.SMTP_PASS;
const port = Number(process.env.SMTP_PORT || 465);

const transporter = configured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

// Never crashes the app: if email fails, we just log it.
async function sendMail(options) {
  if (!transporter) {
    console.log('[mail skipped - SMTP not configured]', options.subject);
    return false;
  }
  try {
    await transporter.sendMail({ from: `"Alumni Hub" <${process.env.SMTP_USER}>`, ...options });
    return true;
  } catch (err) {
    console.error('Mail error:', err.message);
    return false;
  }
}

module.exports = { sendMail };
