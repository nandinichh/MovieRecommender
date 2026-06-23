const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI;

function getClient() {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
}

async function generateRecommendationExplanation(user, recommendations, userStats) {
  const model = getClient().getGenerativeModel({ model: 'gemini-2.0-flash' });

  const topGenres = userStats.genreBreakdown
    .slice(0, 3)
    .map((g) => g.genre_name)
    .join(', ');

  const avgRating =
    userStats.ratingDistribution.length > 0
      ? (
          userStats.ratingDistribution.reduce(
            (sum, r) => sum + parseFloat(r.rating) * parseInt(r.count),
            0
          ) /
          userStats.ratingDistribution.reduce((sum, r) => sum + parseInt(r.count), 0)
        ).toFixed(1)
      : 'N/A';

  const movieList = recommendations
    .slice(0, 5)
    .map((m) => `- "${m.title}" (${extractYear(m.release_date) || 'N/A'})`)
    .join('\n');

  const prompt = `You are a friendly movie recommendation assistant. Generate a personalized, conversational explanation (2-3 paragraphs) for why these movies were recommended to this user.

User Profile:
- Username: ${user.username}
- Favorite genres: ${topGenres || 'varied'}
- Average rating they give: ${avgRating}/5
- Total movies watched: ${userStats.ratingDistribution.reduce((s, r) => s + parseInt(r.count), 0)}

Recommended movies:
${movieList}

Write a warm, enthusiastic explanation that:
1. Acknowledges their viewing tastes and patterns
2. Explains why these specific movies fit their preferences
3. Encourages them to explore something new

Keep it under 150 words and conversational.`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}

function extractYear(releaseDate) {
  if (!releaseDate) return '';
  const d = new Date(releaseDate);
  return isNaN(d.getTime()) ? '' : String(d.getFullYear());
}

async function generateMovieInsight(movie, userRating) {
  const model = getClient().getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `Write a concise, engaging 2-sentence insight about the movie "${movie.title}" (${extractYear(movie.release_date)}).
${userRating ? `The user rated it ${userRating}/5.` : ''}
Overview: ${movie.overview || 'No overview available.'}
Focus on what makes this film special or worth watching. Keep it under 60 words.`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}

module.exports = { generateRecommendationExplanation, generateMovieInsight };
