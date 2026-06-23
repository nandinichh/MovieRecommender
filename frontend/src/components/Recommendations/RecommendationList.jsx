import React, { useEffect, useState } from 'react';
import { recommendationsAPI } from '../../services/api';
import MovieCard from '../Movies/MovieCard';

export default function RecommendationList() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRecommendations(false);
  }, []);

  async function fetchRecommendations(explain) {
    if (explain) setExplaining(true);
    else setLoading(true);
    try {
      const res = await recommendationsAPI.get(12, explain);
      setData(res.data);
    } catch {
      setError('Failed to load recommendations');
    } finally {
      setLoading(false);
      setExplaining(false);
    }
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!data) return null;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '0.25rem' }}>
            Recommended For You
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Powered by collaborative filtering — based on users with similar taste
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => fetchRecommendations(true)}
          disabled={explaining}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          {explaining ? '⏳ Generating...' : '✨ Explain with AI'}
        </button>
      </div>

      {data.explanation && (
        <div style={styles.explanationBox}>
          <div style={styles.explanationHeader}>
            <span style={styles.aiTag}>AI Explanation</span>
            <span style={{ fontSize: '1.2rem' }}>✨</span>
          </div>
          <p style={styles.explanationText}>{data.explanation}</p>
        </div>
      )}

      {data.recommendations.length === 0 ? (
        <div style={styles.empty}>
          <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎬</p>
          <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>No recommendations yet</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Rate some movies to get personalized recommendations
          </p>
        </div>
      ) : (
        <div className="grid-movies">
          {data.recommendations.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  explanationBox: {
    background: 'linear-gradient(135deg, rgba(108, 99, 255, 0.1), rgba(233, 69, 96, 0.05))',
    border: '1px solid rgba(108, 99, 255, 0.3)',
    borderRadius: 'var(--radius)',
    padding: '1.25rem 1.5rem',
    marginBottom: '1.75rem',
  },
  explanationHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  aiTag: {
    background: 'rgba(108, 99, 255, 0.2)',
    color: 'var(--accent-secondary)',
    padding: '0.2rem 0.6rem',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: '600',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  },
  explanationText: {
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    lineHeight: 1.7,
  },
  empty: {
    textAlign: 'center',
    padding: '4rem 2rem',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
  },
};
