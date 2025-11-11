const nodemailer = require('nodemailer');

let transporter;

async function initTransporter() {
  if (transporter) return transporter;

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    // create test account (Ethereal) if no credentials provided
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    console.log('Ethereal account created. View emails at:', 'https://ethereal.email/messages');
    console.log('Ethereal credentials for local dev:', testAccount);
  } else {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
      port: process.env.EMAIL_PORT || 587,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text, html }) {
  const t = await initTransporter();
  const info = await t.sendMail({
    from: process.env.FROM_EMAIL || 'imdb-api@example.com',
    to, subject, text, html
  });
  console.log('Mail sent:', info.messageId);
  // If using Ethereal, log preview URL
  if (nodemailer.getTestMessageUrl) {
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log('Preview URL:', preview);
  }
  return info;
}

module.exports = { sendMail, initTransporter };
