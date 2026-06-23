import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getPosterUrl } from '../../services/api';

const PLACEHOLDER = 'https://via.placeholder.com/342x513/1a1a2e/9ba3af?text=No+Image';

export default function MovieCard({ movie, showRating = false }) {
  const navigate = useNavigate();
  const posterUrl = getPosterUrl(movie.poster_path) || PLACEHOLDER;
  const year = movie.release_date?.split('-')[0] || '';
  const rating = movie.vote_average || movie.predictedRating;

  return (
    <div
      style={styles.card}
      onClick={() => navigate(`/movie/${movie.tmdb_id || movie.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/movie/${movie.tmdb_id || movie.id}`)}
    >
      <div style={styles.posterWrapper}>
        <img src={posterUrl} alt={movie.title} style={styles.poster} loading="lazy" />
        {rating > 0 && (
          <div style={styles.ratingBadge}>
            <span style={styles.star}>★</span>
            {typeof rating === 'number' ? rating.toFixed(1) : rating}
          </div>
        )}
        {movie.userRating && (
          <div style={styles.userRatingBadge}>
            You: {movie.userRating}/5
          </div>
        )}
      </div>
      <div style={styles.info}>
        <p style={styles.title}>{movie.title}</p>
        {year && <p style={styles.year}>{year}</p>}
      </div>
    </div>
  );
}

const styles = {
  card: {
    cursor: 'pointer',
    borderRadius: '10px',
    overflow: 'hidden',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    ':hover': { transform: 'translateY(-4px)' },
  },
  posterWrapper: {
    position: 'relative',
    aspectRatio: '2/3',
    overflow: 'hidden',
  },
  poster: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transition: 'transform 0.3s ease',
  },
  ratingBadge: {
    position: 'absolute',
    top: '0.5rem',
    right: '0.5rem',
    background: 'rgba(0,0,0,0.8)',
    color: '#f59e0b',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '0.2rem',
  },
  userRatingBadge: {
    position: 'absolute',
    bottom: '0.5rem',
    left: '0.5rem',
    background: 'rgba(233, 69, 96, 0.9)',
    color: 'white',
    padding: '0.2rem 0.5rem',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '600',
  },
  star: {
    color: '#f59e0b',
  },
  info: {
    padding: '0.6rem 0.75rem',
  },
  title: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-primary)',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    lineHeight: '1.3',
    marginBottom: '0.2rem',
  },
  year: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
};
