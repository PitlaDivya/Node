require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/user.model');
const Movie = require('../models/movie.model');
const { initTransporter } = require('../utils/mailer');

async function seed() {
  await connectDB();
  // ensure transporter created (prints ethereal info if no env EMAIL_*)
  await initTransporter();

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.SEED_ADMIN_PASS || 'admin123';

  const existing = await User.findOne({ email: adminEmail });
  if (!existing) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await User.create({ email: adminEmail, passwordHash: hash, role: 'admin' });
    console.log('Admin created:', adminEmail, 'password:', adminPassword);
  } else {
    console.log('Admin already exists:', adminEmail);
  }

  const moviesCount = await Movie.countDocuments();
  if (moviesCount === 0) {
    const sample = [
      { name: 'The Shawshank Redemption', rating: 9.3, genres: ['Drama'] },
      { name: 'The Godfather', rating: 9.2, genres: ['Crime', 'Drama'] },
      { name: 'The Dark Knight', rating: 9.0, genres: ['Action', 'Crime', 'Drama'] }
    ];
    await Movie.insertMany(sample);
    console.log('Inserted sample movies');
  } else {
    console.log('Movies already present in DB');
  }

  mongoose.connection.close();
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
