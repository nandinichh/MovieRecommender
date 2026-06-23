const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const tmdb = require('../services/tmdb');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const GUEST_EMAIL = 'guest@cinematch.demo';
const GUEST_USERNAME = 'guestdemo';

// 24 popular movies with varied ratings for a realistic taste profile
const DEMO_RATINGS = [
  { tmdbId: 278,    rating: 5.0 },  // The Shawshank Redemption
  { tmdbId: 238,    rating: 5.0 },  // The Godfather
  { tmdbId: 155,    rating: 5.0 },  // The Dark Knight
  { tmdbId: 27205,  rating: 5.0 },  // Inception
  { tmdbId: 244786, rating: 5.0 },  // Whiplash
  { tmdbId: 496243, rating: 5.0 },  // Parasite
  { tmdbId: 10681,  rating: 5.0 },  // WALL-E
  { tmdbId: 122,    rating: 5.0 },  // The Lord of the Rings: The Return of the King
  { tmdbId: 680,    rating: 4.5 },  // Pulp Fiction
  { tmdbId: 603,    rating: 4.5 },  // The Matrix
  { tmdbId: 157336, rating: 4.5 },  // Interstellar
  { tmdbId: 13,     rating: 4.5 },  // Forrest Gump
  { tmdbId: 424,    rating: 4.5 },  // Schindler's List
  { tmdbId: 769,    rating: 4.5 },  // Goodfellas
  { tmdbId: 120,    rating: 4.5 },  // The Lord of the Rings: The Fellowship of the Ring
  { tmdbId: 862,    rating: 4.5 },  // Toy Story
  { tmdbId: 14160,  rating: 4.5 },  // Up
  { tmdbId: 313369, rating: 4.5 },  // La La Land
  { tmdbId: 419430, rating: 4.5 },  // Get Out
  { tmdbId: 274,    rating: 4.0 },  // The Silence of the Lambs
  { tmdbId: 550,    rating: 4.0 },  // Fight Club
  { tmdbId: 299534, rating: 4.0 },  // Avengers: Endgame
  { tmdbId: 76341,  rating: 4.0 },  // Mad Max: Fury Road
  { tmdbId: 49026,  rating: 3.5 },  // The Dark Knight Rises
];

async function ensureMovieExists(tmdbId) {
  const existing = await pool.query('SELECT id FROM movies WHERE tmdb_id = $1', [tmdbId]);
  if (existing.rows.length > 0) return existing.rows[0].id;

  const tmdbData = await tmdb.getMovieDetails(tmdbId);
  const result = await pool.query(
    `INSERT INTO movies (tmdb_id, title, overview, poster_path, backdrop_path, genres, release_date, vote_average, vote_count, runtime, popularity)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (tmdb_id) DO UPDATE SET title = EXCLUDED.title
     RETURNING id`,
    [
      tmdbData.id, tmdbData.title, tmdbData.overview, tmdbData.poster_path,
      tmdbData.backdrop_path, JSON.stringify(tmdbData.genres || []),
      tmdbData.release_date || null, tmdbData.vote_average || 0,
      tmdbData.vote_count || 0, tmdbData.runtime || null, tmdbData.popularity || 0,
    ]
  );
  return result.rows[0].id;
}

async function seedDemoRatings(userId) {
  const countResult = await pool.query('SELECT COUNT(*) FROM ratings WHERE user_id = $1', [userId]);
  if (parseInt(countResult.rows[0].count) >= 20) return;

  const movieIds = await Promise.all(DEMO_RATINGS.map(({ tmdbId }) => ensureMovieExists(tmdbId)));

  await Promise.all(
    DEMO_RATINGS.map(({ rating }, i) =>
      pool.query(
        `INSERT INTO ratings (user_id, movie_id, rating)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, movie_id) DO NOTHING`,
        [userId, movieIds[i], rating]
      )
    )
  );
}

function generateToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email.toLowerCase(), username.toLowerCase()]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email or username already in use' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [username.toLowerCase(), email.toLowerCase(), passwordHash]
    );

    const user = result.rows[0];
    const token = generateToken(user.id);

    res.status(201).json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, username, email, password_hash FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user.id);
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/guest — log in as the pre-seeded demo account
router.post('/guest', async (req, res) => {
  try {
    let result = await pool.query(
      'SELECT id, username, email FROM users WHERE email = $1',
      [GUEST_EMAIL]
    );

    let user;
    if (result.rows.length === 0) {
      const passwordHash = await bcrypt.hash('guest-demo-password-not-for-login', 12);
      const insert = await pool.query(
        `INSERT INTO users (username, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, username, email`,
        [GUEST_USERNAME, GUEST_EMAIL, passwordHash]
      );
      user = insert.rows[0];
    } else {
      user = result.rows[0];
    }

    await seedDemoRatings(user.id);

    const token = generateToken(user.id);
    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email, isGuest: true },
    });
  } catch (err) {
    console.error('Guest login error:', err);
    res.status(500).json({ error: 'Guest login failed' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, (req, res) => {
  const isGuest = req.user.email === GUEST_EMAIL;
  res.json({ user: { ...req.user, isGuest } });
});

module.exports = router;
