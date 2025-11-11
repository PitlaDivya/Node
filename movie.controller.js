const Movie = require('../models/movie.model');
const exceljs = require('exceljs');

// create manually
exports.createMovie = async (req, res, next) => {
  try {
    const { name, rating, genres = [], watchedUsers = [] } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });

    const movie = await Movie.create({
      name,
      rating: rating ? Number(rating) : 0,
      genres: Array.isArray(genres) ? genres : (typeof genres === 'string' ? genres.split(',').map(s=>s.trim()) : [])
    });
    res.status(201).json(movie);
  } catch (err) { next(err); }
};

// bulk upload (Excel file)
exports.bulkUpload = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Excel file required' });
    const workbook = new exceljs.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const sheet = workbook.worksheets[0];
    const rows = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip header if present
      const name = row.getCell(1).value ? String(row.getCell(1).value).trim() : null;
      const ratingRaw = row.getCell(2).value;
      const genresRaw = row.getCell(3).value ? String(row.getCell(3).value) : '';
      if (!name) return;
      const rating = ratingRaw ? Number(ratingRaw) : 0;
      const genres = genresRaw ? genresRaw.split(',').map(s => s.trim()) : [];
      rows.push({ name, rating, genres });
    });

    // insert many with duplicate prevention by name
    let inserted = 0;
    for (const r of rows) {
      const exists = await Movie.findOne({ name: r.name });
      if (exists) continue;
      await Movie.create(r);
      inserted++;
    }
    res.json({ message: 'Bulk upload complete', processed: rows.length, inserted });
  } catch (err) { next(err); }
};

exports.listMovies = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, genre, minRating } = req.query;
    const q = {};
    if (genre) q.genres = { $in: [genre] };
    if (minRating) q.rating = { $gte: Number(minRating) };

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Movie.find(q).skip(skip).limit(Number(limit)).lean(),
      Movie.countDocuments(q)
    ]);
    res.json({ page: Number(page), limit: Number(limit), total, items });
  } catch (err) { next(err); }
};

exports.getMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ error: 'Not found' });
    res.json(movie);
  } catch (err) { next(err); }
};

exports.updateMovie = async (req, res, next) => {
  try {
    const updates = req.body;
    if (updates.genres && typeof updates.genres === 'string') {
      updates.genres = updates.genres.split(',').map(s => s.trim());
    }
    const movie = await Movie.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!movie) return res.status(404).json({ error: 'Not found' });
    res.json(movie);
  } catch (err) { next(err); }
};

exports.deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndDelete(req.params.id);
    if (!movie) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
};
