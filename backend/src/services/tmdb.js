const axios = require('axios');

const tmdbClient = axios.create({
  baseURL: process.env.TMDB_BASE_URL || 'https://api.themoviedb.org/3',
  params: { api_key: process.env.TMDB_API_KEY },
  timeout: 10000,
});

async function searchMovies(query, page = 1, year = null) {
  const params = { query, page, include_adult: false };
  if (year) params.year = year;
  const response = await tmdbClient.get('/search/movie', { params });
  return response.data;
}

async function getMovieDetails(tmdbId) {
  const response = await tmdbClient.get(`/movie/${tmdbId}`, {
    params: { append_to_response: 'credits,videos' },
  });
  return response.data;
}

async function getPopularMovies(page = 1) {
  const response = await tmdbClient.get('/movie/popular', { params: { page } });
  return response.data;
}

async function getTrendingMovies(timeWindow = 'week') {
  const response = await tmdbClient.get(`/trending/movie/${timeWindow}`);
  return response.data;
}

async function getMoviesByGenre(genreId, page = 1) {
  const response = await tmdbClient.get('/discover/movie', {
    params: { with_genres: genreId, page, sort_by: 'popularity.desc' },
  });
  return response.data;
}

async function getGenres() {
  const response = await tmdbClient.get('/genre/movie/list');
  return response.data.genres;
}

function getPosterUrl(posterPath, size = 'w500') {
  if (!posterPath) return null;
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}

module.exports = {
  searchMovies,
  getMovieDetails,
  getPopularMovies,
  getTrendingMovies,
  getMoviesByGenre,
  getGenres,
  getPosterUrl,
};
