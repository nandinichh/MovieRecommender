const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { getCollaborativeRecommendations, getUserWatchStats } = require('../services/recommendations');
const { generateRecommendationExplanation, generateForYouRecommendations } = require('../services/gemini');
const pool = require('../config/database');
const tmdb = require('../services/tmdb');

const router = express.Router();

// GET /api/recommendations
router.get('/', authenticateToken, async (req, res) => {
  const { limit = 10, explain = 'false' } = req.query;

  try {
    const recommendations = await getCollaborativeRecommendations(req.user.id, parseInt(limit));

    let explanation = null;
    if (explain === 'true' && recommendations.length > 0) {
      const stats = await getUserWatchStats(req.user.id);
      explanation = await generateRecommendationExplanation(req.user, recommendations, stats);
    }

    res.json({ recommendations, explanation });
  } catch (err) {
    console.error('Recommendations error:', err);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// GET /api/recommendations/stats
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await getUserWatchStats(req.user.id);
    res.json(stats);
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/recommendations/for-you
router.get('/for-you', authenticateToken, async (req, res) => {
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: 'AI recommendations not available: GROQ_API_KEY not configured' });
  }
  try {
    const ratingsResult = await pool.query(
      `SELECT m.title, m.genres, m.release_date, r.rating
       FROM ratings r
       JOIN movies m ON r.movie_id = m.id
       WHERE r.user_id = $1
       ORDER BY r.rating DESC, r.watched_at DESC`,
      [req.user.id]
    );

    const ratedCount = ratingsResult.rows.length;

    if (ratedCount < 5) {
      return res.json({ ratedCount, needsMore: true, recommendations: [] });
    }

    const stats = await getUserWatchStats(req.user.id);
    const recommendations = await generateForYouRecommendations(
      req.user,
      ratingsResult.rows,
      stats.genreBreakdown
    );

    // Resolve each AI-suggested title to a TMDB ID so the frontend can use the watchlist API.
    // Use year as a separate filter param (more accurate than appending to query string).
    // Fall back to title-only search if the year-filtered search returns nothing.
    const resolved = await Promise.all(
      recommendations.map(async (rec) => {
        try {
          let searchData = await tmdb.searchMovies(rec.title, 1, rec.year || null);
          if (!searchData.results?.length && rec.year) {
            searchData = await tmdb.searchMovies(rec.title);
          }
          const tmdbId = searchData.results?.[0]?.id ?? null;
          return { ...rec, tmdbId };
        } catch {
          return { ...rec, tmdbId: null };
        }
      })
    );

    res.json({ ratedCount, needsMore: false, recommendations: resolved });
  } catch (err) {
    console.error('For You error:', err);
    res.status(500).json({ error: 'Failed to generate personalized recommendations' });
  }
});

module.exports = router;
