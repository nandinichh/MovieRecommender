const express = require('express');
const pool = require('../config/database');
const tmdb = require('../services/tmdb');
const { generateMovieInsight } = require('../services/gemini');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

async function upsertMovie(tmdbMovie) {
  const result = await pool.query(
    `INSERT INTO movies (tmdb_id, title, overview, poster_path, backdrop_path, genres, release_date, vote_average, vote_count, runtime, popularity)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (tmdb_id) DO UPDATE SET
       title = EXCLUDED.title,
       vote_average = EXCLUDED.vote_average,
       vote_count = EXCLUDED.vote_count,
       popularity = EXCLUDED.popularity
     RETURNING *`,
    [
      tmdbMovie.id,
      tmdbMovie.title,
      tmdbMovie.overview,
      tmdbMovie.poster_path,
      tmdbMovie.backdrop_path,
      JSON.stringify(tmdbMovie.genres || []),
      tmdbMovie.release_date || null,
      tmdbMovie.vote_average || 0,
      tmdbMovie.vote_count || 0,
      tmdbMovie.runtime || null,
      tmdbMovie.popularity || 0,
    ]
  );
  return result.rows[0];
}

// GET /api/movies/search
router.get('/search', authenticateToken, async (req, res) => {
  const { q, page = 1 } = req.query;
  if (!q) return res.status(400).json({ error: 'Query parameter q is required' });

  try {
    const data = await tmdb.searchMovies(q, page);
    res.json(data);
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Failed to search movies' });
  }
});

// GET /api/movies/popular
router.get('/popular', authenticateToken, async (req, res) => {
  const { page = 1 } = req.query;
  try {
    const data = await tmdb.getPopularMovies(page);
    res.json(data);
  } catch (err) {
    console.error('Popular movies error:', err.message);
    res.status(500).json({ error: 'Failed to fetch popular movies' });
  }
});

// GET /api/movies/trending
router.get('/trending', authenticateToken, async (req, res) => {
  const { window = 'week' } = req.query;
  try {
    const data = await tmdb.getTrendingMovies(window);
    res.json(data);
  } catch (err) {
    console.error('Trending movies error:', err.message);
    res.status(500).json({ error: 'Failed to fetch trending movies' });
  }
});

// GET /api/movies/:tmdbId
router.get('/:tmdbId', authenticateToken, async (req, res) => {
  const { tmdbId } = req.params;

  try {
    const tmdbData = await tmdb.getMovieDetails(tmdbId);
    const movie = await upsertMovie(tmdbData);

    const ratingResult = await pool.query(
      'SELECT rating, review FROM ratings WHERE user_id = $1 AND movie_id = $2',
      [req.user.id, movie.id]
    );

    const watchlistResult = await pool.query(
      'SELECT id FROM watchlist WHERE user_id = $1 AND movie_id = $2',
      [req.user.id, movie.id]
    );

    const communityResult = await pool.query(
      'SELECT AVG(rating) as avg_rating, COUNT(*) as rating_count FROM ratings WHERE movie_id = $1',
      [movie.id]
    );

    res.json({
      ...movie,
      credits: tmdbData.credits,
      videos: tmdbData.videos,
      userRating: ratingResult.rows[0] || null,
      inWatchlist: watchlistResult.rows.length > 0,
      communityRating: communityResult.rows[0],
    });
  } catch (err) {
    console.error('Movie detail error:', err.message);
    res.status(500).json({ error: 'Failed to fetch movie details' });
  }
});

// GET /api/movies/:tmdbId/insight
router.get('/:tmdbId/insight', authenticateToken, async (req, res) => {
  const { tmdbId } = req.params;

  try {
    const localResult = await pool.query(
      'SELECT m.*, r.rating as user_rating FROM movies m LEFT JOIN ratings r ON m.id = r.movie_id AND r.user_id = $1 WHERE m.tmdb_id = $2',
      [req.user.id, tmdbId]
    );

    if (localResult.rows.length === 0) {
      return res.status(404).json({ error: 'Movie not found' });
    }

    const movie = localResult.rows[0];
    const insight = await generateMovieInsight(movie, movie.user_rating);
    res.json({ insight });
  } catch (err) {
    console.error('Insight error:', err.message);
    res.status(500).json({ error: 'Failed to generate insight' });
  }
});

module.exports = router;
