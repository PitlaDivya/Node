const mongoose = require('mongoose');

const MovieSchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  rating: { type: Number, min: 0, max: 10, default: 0 },
  genres: [{ type: String }],
  watchedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

module.exports = mongoose.model('Movie', MovieSchema);
