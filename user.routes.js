const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const watchCtrl = require('../controllers/watchlist.controller');

router.use(auth);
router.use(requireRole('user'));

// read-only movie list
router.get('/movies', watchCtrl.listAllMoviesForUser);

// watchlist
router.post('/watchlist', watchCtrl.addToWatchlist);
router.put('/watchlist/:id', watchCtrl.updateStatus);
router.get('/watchlist', watchCtrl.viewWatchlist);

module.exports = router;
