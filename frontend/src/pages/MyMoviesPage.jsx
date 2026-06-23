import React, { useEffect, useState } from 'react';
import { ratingsAPI } from '../services/api';
import MovieCard from '../components/Movies/MovieCard';

export default function MyMoviesPage() {
  const [tab, setTab] = useState('rated');
  const [rated, setRated] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    if (tab === 'rated') {
      ratingsAPI.myRatings(page)
        .then((res) => {
          setRated(res.data.ratings);
          setTotalPages(res.data.totalPages);
        })
        .finally(() => setLoading(false));
    } else {
      ratingsAPI.getWatchlist()
        .then((res) => setWatchlist(res.data))
        .finally(() => setLoading(false));
    }
  }, [tab, page]);

  const movies = tab === 'rated' ? rated : watchlist;

  return (
    <div style={{ padding: '2rem 0' }}>
      <h1 className="page-title">My Movies</h1>

      <div style={styles.tabs}>
        <button
          className={`btn ${tab === 'rated' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setTab('rated'); setPage(1); }}
        >
          Rated
        </button>
        <button
          className={`btn ${tab === 'watchlist' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setTab('watchlist'); }}
        >
          Watchlist
        </button>
      </div>

      {loading ? (
        <div className="loading-spinner"><div className="spinner" /></div>
      ) : movies.length === 0 ? (
        <div style={styles.empty}>
          <p style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{tab === 'rated' ? '🎬' : '📋'}</p>
          <p style={{ fontWeight: '600' }}>
            {tab === 'rated' ? "You haven't rated any movies yet" : 'Your watchlist is empty'}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.4rem' }}>
            Browse movies and {tab === 'rated' ? 'rate them' : 'add them to your watchlist'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid-movies">
            {movies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={{
                  ...movie,
                  userRating: tab === 'rated' ? movie.rating : undefined,
                }}
              />
            ))}
          </div>

          {tab === 'rated' && totalPages > 1 && (
            <div style={styles.pagination}>
              <button
                className="btn btn-secondary"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Prev
              </button>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary"
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const styles = {
  tabs: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '2rem',
  },
  empty: {
    textAlign: 'center',
    padding: '4rem 2rem',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
  },
  pagination: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
    marginTop: '2rem',
  },
};
