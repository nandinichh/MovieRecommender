const pool = require('../config/database');

function cosineSimilarity(vecA, vecB) {
  const allKeys = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
  let dot = 0, normA = 0, normB = 0;

  for (const key of allKeys) {
    const a = vecA[key] || 0;
    const b = vecB[key] || 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function buildRatingMatrix() {
  const result = await pool.query(`
    SELECT r.user_id, r.movie_id, r.rating
    FROM ratings r
  `);

  const matrix = {};
  for (const row of result.rows) {
    if (!matrix[row.user_id]) matrix[row.user_id] = {};
    matrix[row.user_id][row.movie_id] = parseFloat(row.rating);
  }
  return matrix;
}

async function getCollaborativeRecommendations(userId, limit = 10) {
  const matrix = await buildRatingMatrix();
  const userRatings = matrix[userId];

  if (!userRatings || Object.keys(userRatings).length === 0) {
    return getPopularFallback(limit);
  }

  const similarities = [];
  for (const [otherUserId, otherRatings] of Object.entries(matrix)) {
    if (otherUserId === userId) continue;
    const sim = cosineSimilarity(userRatings, otherRatings);
    if (sim > 0) similarities.push({ userId: otherUserId, sim, ratings: otherRatings });
  }

  similarities.sort((a, b) => b.sim - a.sim);
  const topNeighbors = similarities.slice(0, 20);

  const ratedMovies = new Set(Object.keys(userRatings));
  const candidateScores = {};

  for (const neighbor of topNeighbors) {
    for (const [movieId, rating] of Object.entries(neighbor.ratings)) {
      if (ratedMovies.has(movieId)) continue;
      if (!candidateScores[movieId]) {
        candidateScores[movieId] = { weightedSum: 0, simSum: 0 };
      }
      candidateScores[movieId].weightedSum += neighbor.sim * rating;
      candidateScores[movieId].simSum += Math.abs(neighbor.sim);
    }
  }

  const recommendations = Object.entries(candidateScores)
    .map(([movieId, scores]) => ({
      movieId: parseInt(movieId),
      predictedRating: scores.weightedSum / scores.simSum,
    }))
    .sort((a, b) => b.predictedRating - a.predictedRating)
    .slice(0, limit);

  if (recommendations.length === 0) {
    return getPopularFallback(limit);
  }

  const movieIds = recommendations.map((r) => r.movieId);
  const moviesResult = await pool.query(
    `SELECT * FROM movies WHERE id = ANY($1::int[])`,
    [movieIds]
  );

  const movieMap = {};
  for (const movie of moviesResult.rows) {
    movieMap[movie.id] = movie;
  }

  return recommendations
    .filter((r) => movieMap[r.movieId])
    .map((r) => ({ ...movieMap[r.movieId], predictedRating: r.predictedRating }));
}

async function getPopularFallback(limit = 10) {
  const result = await pool.query(`
    SELECT m.*, AVG(r.rating) as avg_rating, COUNT(r.id) as rating_count
    FROM movies m
    LEFT JOIN ratings r ON m.id = r.movie_id
    GROUP BY m.id
    ORDER BY rating_count DESC, avg_rating DESC
    LIMIT $1
  `, [limit]);
  return result.rows;
}

async function getUserWatchStats(userId) {
  const result = await pool.query(`
    SELECT
      DATE_TRUNC('month', r.watched_at) as month,
      COUNT(*) as movies_watched,
      AVG(r.rating) as avg_rating,
      SUM(COALESCE(m.runtime, 0)) as total_minutes
    FROM ratings r
    JOIN movies m ON r.movie_id = m.id
    WHERE r.user_id = $1
    GROUP BY DATE_TRUNC('month', r.watched_at)
    ORDER BY month DESC
    LIMIT 12
  `, [userId]);

  const genreResult = await pool.query(`
    SELECT
      genre->>'name' as genre_name,
      COUNT(*) as count,
      AVG(r.rating) as avg_rating
    FROM ratings r
    JOIN movies m ON r.movie_id = m.id
    CROSS JOIN LATERAL jsonb_array_elements(m.genres) as genre
    WHERE r.user_id = $1
    GROUP BY genre->>'name'
    ORDER BY count DESC
    LIMIT 10
  `, [userId]);

  const ratingDist = await pool.query(`
    SELECT rating, COUNT(*) as count
    FROM ratings
    WHERE user_id = $1
    GROUP BY rating
    ORDER BY rating
  `, [userId]);

  return {
    monthlyActivity: result.rows,
    genreBreakdown: genreResult.rows,
    ratingDistribution: ratingDist.rows,
  };
}

module.exports = {
  getCollaborativeRecommendations,
  getPopularFallback,
  getUserWatchStats,
};
