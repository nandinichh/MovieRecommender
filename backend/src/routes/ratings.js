const express = require('express');
const pool = require('../config/database');
const tmdb = require('../services/tmdb');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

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

// POST /api/ratings — rate a movie
router.post('/', authenticateToken, async (req, res) => {
  const { tmdbId, rating, review } = req.body;

  if (!tmdbId || !rating) {
    return res.status(400).json({ error: 'tmdbId and rating are required' });
  }

  if (rating < 0.5 || rating > 5.0) {
    return res.status(400).json({ error: 'Rating must be between 0.5 and 5.0' });
  }

  try {
    const movieId = await ensureMovieExists(tmdbId);

    const result = await pool.query(
      `INSERT INTO ratings (user_id, movie_id, rating, review)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, movie_id) DO UPDATE SET rating = $3, review = $4, watched_at = NOW()
       RETURNING *`,
      [req.user.id, movieId, rating, review || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Rating error:', err);
    res.status(500).json({ error: 'Failed to save rating' });
  }
});

// DELETE /api/ratings/:tmdbId
router.delete('/:tmdbId', authenticateToken, async (req, res) => {
  const { tmdbId } = req.params;
  try {
    const movieResult = await pool.query('SELECT id FROM movies WHERE tmdb_id = $1', [tmdbId]);
    if (movieResult.rows.length === 0) {
      return res.status(404).json({ error: 'Movie not found' });
    }

    await pool.query(
      'DELETE FROM ratings WHERE user_id = $1 AND movie_id = $2',
      [req.user.id, movieResult.rows[0].id]
    );

    res.json({ message: 'Rating removed' });
  } catch (err) {
    console.error('Delete rating error:', err);
    res.status(500).json({ error: 'Failed to remove rating' });
  }
});

// GET /api/ratings/me — current user's ratings
router.get('/me', authenticateToken, async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await pool.query(
      `SELECT r.*, m.title, m.poster_path, m.tmdb_id, m.genres, m.release_date, m.vote_average
       FROM ratings r
       JOIN movies m ON r.movie_id = m.id
       WHERE r.user_id = $1
       ORDER BY r.watched_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM ratings WHERE user_id = $1',
      [req.user.id]
    );

    res.json({
      ratings: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    console.error('Get ratings error:', err);
    res.status(500).json({ error: 'Failed to fetch ratings' });
  }
});

// POST /api/ratings/watchlist — add to watchlist
router.post('/watchlist', authenticateToken, async (req, res) => {
  const { tmdbId } = req.body;
  if (!tmdbId) return res.status(400).json({ error: 'tmdbId is required' });

  try {
    const movieId = await ensureMovieExists(tmdbId);
    await pool.query(
      'INSERT INTO watchlist (user_id, movie_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.user.id, movieId]
    );
    res.status(201).json({ message: 'Added to watchlist' });
  } catch (err) {
    console.error('Watchlist error:', err);
    res.status(500).json({ error: 'Failed to add to watchlist' });
  }
});

// DELETE /api/ratings/watchlist/:tmdbId
router.delete('/watchlist/:tmdbId', authenticateToken, async (req, res) => {
  const { tmdbId } = req.params;
  try {
    const movieResult = await pool.query('SELECT id FROM movies WHERE tmdb_id = $1', [tmdbId]);
    if (movieResult.rows.length === 0) return res.status(404).json({ error: 'Movie not found' });

    await pool.query(
      'DELETE FROM watchlist WHERE user_id = $1 AND movie_id = $2',
      [req.user.id, movieResult.rows[0].id]
    );
    res.json({ message: 'Removed from watchlist' });
  } catch (err) {
    console.error('Remove watchlist error:', err);
    res.status(500).json({ error: 'Failed to remove from watchlist' });
  }
});

// GET /api/ratings/watchlist
router.get('/watchlist', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT w.added_at, m.* FROM watchlist w
       JOIN movies m ON w.movie_id = m.id
       WHERE w.user_id = $1
       ORDER BY w.added_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Get watchlist error:', err);
    res.status(500).json({ error: 'Failed to fetch watchlist' });
  }
});

module.exports = router;
