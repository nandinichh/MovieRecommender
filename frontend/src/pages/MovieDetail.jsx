import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { moviesAPI, ratingsAPI, getBackdropUrl, getPosterUrl } from '../services/api';
import StarRating from '../components/Movies/StarRating';

const PLACEHOLDER_POSTER = 'https://via.placeholder.com/342x513/1a1a2e/9ba3af?text=No+Poster';

export default function MovieDetail() {
  const { tmdbId } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userRating, setUserRating] = useState(0);
  const [review, setReview] = useState('');
  const [ratingLoading, setRatingLoading] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [insight, setInsight] = useState('');
  const [insightLoading, setInsightLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    moviesAPI.details(tmdbId)
      .then((res) => {
        const data = res.data;
        setMovie(data);
        setUserRating(data.userRating?.rating || 0);
        setReview(data.userRating?.review || '');
        setInWatchlist(data.inWatchlist || false);
      })
      .catch(() => setError('Failed to load movie'))
      .finally(() => setLoading(false));
  }, [tmdbId]);

  const handleRate = async () => {
    if (!userRating) return;
    setRatingLoading(true);
    try {
      await ratingsAPI.rate({ tmdbId: parseInt(tmdbId), rating: userRating, review });
    } catch (err) {
      console.error(err);
    } finally {
      setRatingLoading(false);
    }
  };

  const handleRemoveRating = async () => {
    setRatingLoading(true);
    try {
      await ratingsAPI.remove(tmdbId);
      setUserRating(0);
      setReview('');
    } catch (err) {
      console.error(err);
    } finally {
      setRatingLoading(false);
    }
  };

  const handleWatchlist = async () => {
    try {
      if (inWatchlist) {
        await ratingsAPI.removeFromWatchlist(tmdbId);
      } else {
        await ratingsAPI.addToWatchlist(parseInt(tmdbId));
      }
      setInWatchlist(!inWatchlist);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInsight = async () => {
    setInsightLoading(true);
    try {
      const res = await moviesAPI.insight(tmdbId);
      setInsight(res.data.insight);
    } catch {
      setInsight('Failed to generate insight.');
    } finally {
      setInsightLoading(false);
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div style={{ padding: '2rem' }} className="error-message">{error}</div>;
  if (!movie) return null;

  const backdropUrl = getBackdropUrl(movie.backdrop_path);
  const posterUrl = getPosterUrl(movie.poster_path, 'w342') || PLACEHOLDER_POSTER;
  const genres = typeof movie.genres === 'string' ? JSON.parse(movie.genres) : (movie.genres || []);
  const directors = movie.credits?.crew?.filter((c) => c.job === 'Director') || [];
  const cast = movie.credits?.cast?.slice(0, 6) || [];
  const year = movie.release_date?.split('-')[0] || '';

  return (
    <div>
      {backdropUrl && (
        <div style={{ ...styles.backdrop, backgroundImage: `url(${backdropUrl})` }}>
          <div style={styles.backdropOverlay} />
        </div>
      )}

      <div style={styles.content}>
        <div style={styles.mainRow}>
          <img src={posterUrl} alt={movie.title} style={styles.poster} />

          <div style={styles.info}>
            <h1 style={styles.title}>{movie.title}</h1>

            <div style={styles.meta}>
              {year && <span style={styles.metaItem}>{year}</span>}
              {movie.runtime && <span style={styles.metaItem}>{movie.runtime} min</span>}
              {movie.vote_average > 0 && (
                <span style={styles.metaItem}>⭐ {parseFloat(movie.vote_average).toFixed(1)}/10</span>
              )}
            </div>

            <div style={styles.genres}>
              {genres.map((g) => (
                <span key={g.id || g.name} className="badge badge-accent">{g.name}</span>
              ))}
            </div>

            {directors.length > 0 && (
              <p style={styles.director}>
                <span style={{ color: 'var(--text-secondary)' }}>Directed by </span>
                {directors.map((d) => d.name).join(', ')}
              </p>
            )}

            {movie.overview && <p style={styles.overview}>{movie.overview}</p>}

            <div style={styles.actions}>
              <button className="btn btn-secondary" onClick={handleWatchlist}>
                {inWatchlist ? '✓ In Watchlist' : '+ Watchlist'}
              </button>
              <button
                className="btn btn-ghost"
                onClick={fetchInsight}
                disabled={insightLoading}
              >
                {insightLoading ? '⏳' : '✨ AI Insight'}
              </button>
            </div>

            {insight && (
              <div style={styles.insightBox}>
                <span style={styles.insightTag}>AI Insight</span>
                <p style={styles.insightText}>{insight}</p>
              </div>
            )}

            <div style={styles.ratingSection}>
              <h3 style={styles.ratingSectionTitle}>Your Rating</h3>
              <StarRating value={userRating} onChange={setUserRating} size="2rem" />
              <textarea
                className="form-input"
                placeholder="Write a review (optional)..."
                value={review}
                onChange={(e) => setReview(e.target.value)}
                rows={3}
                style={{ marginTop: '0.75rem', resize: 'vertical' }}
              />
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
                <button className="btn btn-primary" onClick={handleRate} disabled={!userRating || ratingLoading}>
                  {ratingLoading ? 'Saving...' : 'Save Rating'}
                </button>
                {userRating > 0 && (
                  <button className="btn btn-secondary" onClick={handleRemoveRating} disabled={ratingLoading}>
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {cast.length > 0 && (
          <div style={styles.castSection}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem', fontWeight: '700' }}>Cast</h3>
            <div style={styles.castGrid}>
              {cast.map((member) => (
                <div key={member.id} style={styles.castCard}>
                  <img
                    src={
                      member.profile_path
                        ? `https://image.tmdb.org/t/p/w138_and_h175_face${member.profile_path}`
                        : 'https://via.placeholder.com/138x175/1a1a2e/9ba3af?text=?'
                    }
                    alt={member.name}
                    style={styles.castPhoto}
                  />
                  <p style={styles.castName}>{member.name}</p>
                  <p style={styles.castChar}>{member.character}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    height: '350px',
    backgroundSize: 'cover',
    backgroundPosition: 'center top',
    position: 'relative',
  },
  backdropOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(to bottom, rgba(15,15,26,0.3) 0%, var(--bg-primary) 100%)',
  },
  content: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '0 1.5rem 3rem',
    marginTop: '-180px',
    position: 'relative',
    zIndex: 1,
  },
  mainRow: {
    display: 'flex',
    gap: '2rem',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
  poster: {
    width: '220px',
    minWidth: '180px',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow)',
    flexShrink: 0,
  },
  info: {
    flex: 1,
    minWidth: '280px',
    paddingTop: '1rem',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '800',
    marginBottom: '0.75rem',
    lineHeight: 1.2,
  },
  meta: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '0.75rem',
    flexWrap: 'wrap',
  },
  metaItem: {
    color: 'var(--text-secondary)',
    fontSize: '0.9rem',
  },
  genres: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    marginBottom: '1rem',
  },
  director: {
    fontSize: '0.9rem',
    marginBottom: '1rem',
    color: 'var(--text-primary)',
  },
  overview: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    lineHeight: 1.7,
    marginBottom: '1.25rem',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
  },
  insightBox: {
    background: 'rgba(108, 99, 255, 0.08)',
    border: '1px solid rgba(108, 99, 255, 0.25)',
    borderRadius: 'var(--radius-sm)',
    padding: '1rem',
    marginBottom: '1.25rem',
  },
  insightTag: {
    fontSize: '0.7rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--accent-secondary)',
    display: 'block',
    marginBottom: '0.4rem',
  },
  insightText: {
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    lineHeight: 1.6,
  },
  ratingSection: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '1.25rem',
  },
  ratingSectionTitle: {
    fontSize: '1rem',
    fontWeight: '700',
    marginBottom: '0.75rem',
  },
  castSection: {
    marginTop: '2.5rem',
  },
  castGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
    gap: '1rem',
  },
  castCard: {
    textAlign: 'center',
  },
  castPhoto: {
    width: '100%',
    aspectRatio: '2/3',
    objectFit: 'cover',
    borderRadius: 'var(--radius-sm)',
    marginBottom: '0.4rem',
    background: 'var(--bg-secondary)',
  },
  castName: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--text-primary)',
    lineHeight: 1.2,
  },
  castChar: {
    fontSize: '0.72rem',
    color: 'var(--text-muted)',
    marginTop: '0.2rem',
  },
};
