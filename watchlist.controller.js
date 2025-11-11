const Watchlist = require('../models/watchlist.model');
const Movie = require('../models/movie.model');
const User = require('../models/user.model');

exports.listAllMoviesForUser = async (req, res, next) => {
  try {
    const movies = await Movie.find().lean();
    res.json(movies);
  } catch (err) { next(err); }
};

exports.addToWatchlist = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { movieId } = req.body;
    if (!movieId) return res.status(400).json({ error: 'movieId required' });

    const movie = await Movie.findById(movieId);
    if (!movie) return res.status(404).json({ error: 'Movie not found' });

    // create watchlist entry; unique index prevents duplicates
    const entry = await Watchlist.findOneAndUpdate(
      { user: userId, movie: movieId },
      { user: userId, movie: movieId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // add to user's watchlist array if not present
    await User.findByIdAndUpdate(userId, { $addToSet: { watchlist: entry._id } });
    res.status(201).json(entry);
  } catch (err) { next(err); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const entryId = req.params.id;
    const { status } = req.body;
    if (!['Need to watch', 'Watching', 'Watched'].includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const entry = await Watchlist.findOneAndUpdate({ _id: entryId, user: req.user._id }, { status }, { new: true });
    if (!entry) return res.status(404).json({ error: 'Watchlist entry not found' });

    // If status is 'Watched' add user to movie.watchedUsers
    if (status === 'Watched') {
      await Movie.findByIdAndUpdate(entry.movie, { $addToSet: { watchedUsers: req.user._id } });
    }
    res.json(entry);
  } catch (err) { next(err); }
};

exports.viewWatchlist = async (req, res, next) => {
  try {
    const entries = await Watchlist.find({ user: req.user._id })
      .populate('movie')
      .lean();
    res.json(entries);
  } catch (err) { next(err); }
};
