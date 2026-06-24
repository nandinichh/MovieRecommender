const { GoogleGenerativeAI } = require('@google/generative-ai');
const Groq = require('groq-sdk');

let genAI;
let groqClient;

function getClient() {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
}

function getGroqClient() {
  if (!groqClient) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return groqClient;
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

async function generateForYouRecommendations(user, ratedMovies, genreBreakdown) {
  const topGenres = genreBreakdown
    .slice(0, 5)
    .map((g) => `${g.genre_name} (avg: ${parseFloat(g.avg_rating).toFixed(1)}/5)`)
    .join(', ');

  const ratingHistory = ratedMovies
    .slice(0, 25)
    .map((m) => {
      const genres = typeof m.genres === 'string' ? JSON.parse(m.genres) : m.genres || [];
      const genreNames = genres.map((g) => g.name).join(', ');
      return `- "${m.title}" (${extractYear(m.release_date) || 'N/A'}): ${m.rating}/5${genreNames ? ` [${genreNames}]` : ''}`;
    })
    .join('\n');

  const prompt = `You are a knowledgeable, enthusiastic film-lover friend giving personalized movie recommendations.

User "${user.username}" has rated these movies:
${ratingHistory}

Their favorite genres (with how well they rate them): ${topGenres || 'varied'}

Based on their taste, recommend exactly 5 movies they have NOT listed above. Return ONLY a valid JSON array — no markdown, no explanation outside the JSON:
[
  {
    "title": "Movie Title",
    "year": "2019",
    "genres": ["Drama", "Thriller"],
    "explanation": "2-3 sentence personalized explanation referencing specific movies they rated highly or genres they love. Use third person or passive voice — never use 'I' or 'you'. Examples: 'Fans of X tend to love this.', 'This film shares the same DNA as Y.', 'Anyone drawn to Z will find this essential.'"
  }
]

Rules:
- Recommend real, well-known films only
- Each explanation must be specific to THIS user's history (reference their high-rated films or favorite genres by name)
- NEVER use the words "I" or "you" in any explanation — use third person or passive voice only
- Tone: warm, enthusiastic — not a product description
- Do NOT recommend any movie already in their rating list
- Return only the JSON array, absolutely no other text`;

  const completion = await getGroqClient().chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: prompt }],
  });

  const text = completion.choices[0].message.content;
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}

module.exports = { generateRecommendationExplanation, generateMovieInsight, generateForYouRecommendations };
