const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/auth.controller');

router.post('/signup', authCtrl.signup);
router.post('/login', authCtrl.loginGenerate2FA); // user login: generate 2FA
router.post('/verify-2fa', authCtrl.verify2FA);   // user verify -> JWT
router.post('/admin/login', authCtrl.adminLogin); // admin direct login -> JWT

module.exports = router;
