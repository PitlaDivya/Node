const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer(); // memory storage
const auth = require('../middleware/auth');
const requireRole = require('../middleware/roleCheck');
const movieCtrl = require('../controllers/movie.controller');

// protect all admin movie endpoints
router.use(auth);
router.use(requireRole('admin'));

router.post('/', movieCtrl.createMovie);
router.post('/bulk-upload', upload.single('file'), movieCtrl.bulkUpload);
router.get('/', movieCtrl.listMovies);
router.get('/:id', movieCtrl.getMovie);
router.put('/:id', movieCtrl.updateMovie);
router.delete('/:id', movieCtrl.deleteMovie);

module.exports = router;
