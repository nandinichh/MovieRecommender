import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  guestLogin: () => api.post('/auth/guest'),
  me: () => api.get('/auth/me'),
};

export const moviesAPI = {
  search: (q, page = 1) => api.get('/movies/search', { params: { q, page } }),
  popular: (page = 1) => api.get('/movies/popular', { params: { page } }),
  trending: (window = 'week') => api.get('/movies/trending', { params: { window } }),
  details: (tmdbId) => api.get(`/movies/${tmdbId}`),
  insight: (tmdbId) => api.get(`/movies/${tmdbId}/insight`),
};

export const ratingsAPI = {
  rate: (data) => api.post('/ratings', data),
  remove: (tmdbId) => api.delete(`/ratings/${tmdbId}`),
  myRatings: (page = 1) => api.get('/ratings/me', { params: { page } }),
  addToWatchlist: (tmdbId) => api.post('/ratings/watchlist', { tmdbId }),
  removeFromWatchlist: (tmdbId) => api.delete(`/ratings/watchlist/${tmdbId}`),
  getWatchlist: () => api.get('/ratings/watchlist'),
};

export const recommendationsAPI = {
  get: (limit = 10, explain = false) =>
    api.get('/recommendations', { params: { limit, explain: explain.toString() } }),
  stats: () => api.get('/recommendations/stats'),
  forYou: () => api.get('/recommendations/for-you'),
};

export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
export const getPosterUrl = (path, size = 'w342') =>
  path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
export const getBackdropUrl = (path, size = 'w1280') =>
  path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;

export default api;
