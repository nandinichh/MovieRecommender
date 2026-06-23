const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { getCollaborativeRecommendations, getUserWatchStats } = require('../services/recommendations');
const { generateRecommendationExplanation } = require('../services/gemini');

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

module.exports = router;
