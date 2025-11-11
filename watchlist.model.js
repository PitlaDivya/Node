const mongoose = require('mongoose');

const WatchlistSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
  status: { type: String, enum: ['Need to watch', 'Watching', 'Watched'], default: 'Need to watch' }
}, { timestamps: true });

WatchlistSchema.index({ user: 1, movie: 1 }, { unique: true }); // user can't add same movie twice

module.exports = mongoose.model('Watchlist', WatchlistSchema);
