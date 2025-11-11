const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const validator = require('validator');

const User = require('../models/user.model');
const { sendMail } = require('../utils/mailer');

function signJwt(user) {
  const payload = { sub: user._id.toString(), role: user.role };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

exports.signup = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !validator.isEmail(email)) return res.status(400).json({ error: 'Valid email required' });
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password min 6 chars' });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email: email.toLowerCase(), passwordHash: hash, role: 'user' });
    res.status(201).json({ message: 'User created', userId: user._id });
  } catch (err) {
    next(err);
  }
};

// Step 1: user login -> generate 2FA code and send email
exports.loginGenerate2FA = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' });

    // generate short numeric code
    const code = (Math.floor(100000 + Math.random() * 900000)).toString(); // 6 digits
    user.twoFACode = code;
    user.twoFAExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    await sendMail({
      to: user.email,
      subject: 'Your 2FA code',
      text: `Your 2FA code is ${code}. Expires in 10 minutes.`
    });

    res.json({ message: '2FA code sent to email' });
  } catch (err) {
    next(err);
  }
};

// Step 2: verify code -> return JWT
exports.verify2FA = async (req, res, next) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ error: 'Email and code required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ error: 'Invalid user' });

    if (!user.twoFACode || !user.twoFAExpires) return res.status(400).json({ error: '2FA not generated' });
    if (new Date() > user.twoFAExpires) return res.status(400).json({ error: '2FA code expired' });
    if (user.twoFACode !== code) return res.status(400).json({ error: 'Invalid 2FA code' });

    // clear 2FA fields
    user.twoFACode = undefined;
    user.twoFAExpires = undefined;
    await user.save();

    const token = signJwt(user);
    res.json({ token });
  } catch (err) {
    next(err);
  }
};

// Admin direct login (email+password)
exports.adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email + password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    if (user.role !== 'admin') return res.status(403).json({ error: 'Not an admin' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' });

    const token = signJwt(user);
    res.json({ token });
  } catch (err) {
    next(err);
  }
};
