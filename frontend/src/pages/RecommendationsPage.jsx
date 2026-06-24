import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { recommendationsAPI, ratingsAPI, moviesAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const MIN_RATINGS = 5;

export default function RecommendationsPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchForYou = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await recommendationsAPI.forYou();
      setData(res.data);
    } catch {
      setError('Failed to generate recommendations. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchForYou();
  }, [fetchForYou]);

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingState}>
          <div className="spinner" style={{ width: '2.5rem', height: '2.5rem', marginBottom: '1.25rem' }} />
          <p style={styles.loadingText}>Analyzing your taste...</p>
          <p style={styles.loadingSubtext}>Reviewing your ratings to find your perfect picks...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>
            <span style={styles.sparkle}>✨</span> For You
          </h1>
          <p style={styles.subtitle}>
            {data?.needsMore
              ? 'Rate more movies to unlock your personalized picks'
              : 'Picked for you based on your ratings'}
          </p>
        </div>

        {!data?.needsMore && (
          <button
            className="btn btn-secondary"
            onClick={() => fetchForYou(true)}
            disabled={refreshing}
            style={styles.refreshBtn}
          >
            {refreshing ? (
              <>
                <div className="spinner" style={{ width: '0.9rem', height: '0.9rem', borderWidth: '2px' }} />
                Refreshing...
              </>
            ) : (
              '↻ Refresh'
            )}
          </button>
        )}
      </div>

      {error && (
        <div className="error-message" style={{ marginBottom: '1.5rem' }}>
          {error}
          <button
            className="btn btn-secondary"
            onClick={() => fetchForYou()}
            style={{ marginLeft: '1rem' }}
          >
            Retry
          </button>
        </div>
      )}

      {data?.needsMore ? (
        <LockedState ratedCount={data.ratedCount} />
      ) : (
        <RecommendationCards
          recommendations={data?.recommendations || []}
          refreshing={refreshing}
        />
      )}
    </div>
  );
}

function LockedState({ ratedCount }) {
  const progress = (ratedCount / MIN_RATINGS) * 100;
  const remaining = MIN_RATINGS - ratedCount;

  return (
    <div style={styles.lockedCard}>
      <div style={styles.lockedIcon}>🔮</div>
      <h2 style={styles.lockedTitle}>Your personalized picks are almost ready</h2>
      <p style={styles.lockedDesc}>
        Rate {remaining} more {remaining === 1 ? 'movie' : 'movies'} and we'll analyze your taste to
        find 5 films you'll genuinely love — with personal explanations for each one.
      </p>

      <div style={styles.progressWrapper}>
        <div style={styles.progressHeader}>
          <span style={styles.progressLabel}>Ratings</span>
          <span style={styles.progressCount}>{ratedCount} / {MIN_RATINGS}</span>
        </div>
        <div style={styles.progressBar}>
          <div style={{ ...styles.progressFill, width: `${progress}%` }} />
        </div>
      </div>

      <Link to="/" className="btn btn-primary" style={{ marginTop: '1.5rem', display: 'inline-block' }}>
        Browse Movies to Rate
      </Link>
    </div>
  );
}

function RecommendationCards({ recommendations, refreshing }) {
  if (!recommendations.length) return null;

  return (
    <div style={{ opacity: refreshing ? 0.5 : 1, transition: 'opacity 0.3s' }}>
      {recommendations.map((rec, i) => (
        <RecommendationCard key={`${rec.title}-${i}`} rec={rec} index={i} />
      ))}
    </div>
  );
}

function RecommendationCard({ rec, index }) {
  const [inWatchlist, setInWatchlist] = useState(false);
  const [adding, setAdding] = useState(false);
  const [watchlistError, setWatchlistError] = useState('');

  const handleWatchlist = async () => {
    if (inWatchlist || adding) return;
    setAdding(true);
    setWatchlistError('');
    try {
      let tmdbId = rec.tmdbId;

      // If the backend didn't resolve a tmdbId, try a live TMDB search
      if (!tmdbId) {
        const query = rec.year ? `${rec.title} ${rec.year}` : rec.title;
        const searchRes = await moviesAPI.search(query);
        tmdbId = searchRes.data.results?.[0]?.id;

        // Second fallback: title only (in case year caused a mismatch)
        if (!tmdbId && rec.year) {
          const fallback = await moviesAPI.search(rec.title);
          tmdbId = fallback.data.results?.[0]?.id;
        }
      }

      if (!tmdbId) {
        setWatchlistError('Could not find this movie in the database. Try searching for it manually.');
        return;
      }

      await ratingsAPI.addToWatchlist(tmdbId);
      setInWatchlist(true);
    } catch (err) {
      console.error('Watchlist error:', err);
      const msg = err.response?.data?.error || 'Failed to add to watchlist. Please try again.';
      setWatchlistError(msg);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.cardLeft}>
        <div style={styles.cardIndex}>{index + 1}</div>
      </div>
      <div style={styles.cardBody}>
        <div style={styles.cardHeader}>
          <div>
            <h3 style={styles.cardTitle}>{rec.title}</h3>
            <div style={styles.cardMeta}>
              {rec.year && <span style={styles.metaChip}>{rec.year}</span>}
              {rec.genres?.map((g) => (
                <span key={g} style={styles.genreChip}>{g}</span>
              ))}
            </div>
          </div>
          <div style={styles.aiTag}>✨ AI Pick</div>
        </div>
        <p style={styles.explanation}>{rec.explanation}</p>
        <div style={styles.watchlistRow}>
          <button
            className="btn btn-secondary"
            onClick={handleWatchlist}
            disabled={inWatchlist || adding}
            style={styles.watchlistBtn}
          >
            {inWatchlist ? '✓ In Watchlist' : adding ? 'Adding...' : '+ Add to Watchlist'}
          </button>
          {watchlistError && (
            <span style={styles.watchlistErr}>{watchlistError}</span>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    padding: '2rem 0',
    maxWidth: '860px',
    margin: '0 auto',
  },
  loadingState: {
    textAlign: 'center',
    padding: '6rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: 'var(--text-primary)',
    marginBottom: '0.4rem',
  },
  loadingSubtext: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '2rem',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '800',
    marginBottom: '0.4rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  sparkle: {
    fontSize: '1.6rem',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
  },
  refreshBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexShrink: 0,
  },
  lockedCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '3rem 2rem',
    textAlign: 'center',
    maxWidth: '560px',
    margin: '0 auto',
  },
  lockedIcon: {
    fontSize: '3.5rem',
    marginBottom: '1.25rem',
  },
  lockedTitle: {
    fontSize: '1.3rem',
    fontWeight: '700',
    marginBottom: '0.75rem',
    color: 'var(--text-primary)',
  },
  lockedDesc: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    lineHeight: 1.7,
    marginBottom: '1.75rem',
  },
  progressWrapper: {
    maxWidth: '320px',
    margin: '0 auto',
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '0.5rem',
  },
  progressLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  progressCount: {
    fontSize: '0.8rem',
    color: 'var(--accent)',
    fontWeight: '700',
  },
  progressBar: {
    height: '8px',
    background: 'var(--bg-secondary)',
    borderRadius: '999px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, var(--accent-secondary), var(--accent))',
    borderRadius: '999px',
    transition: 'width 0.6s ease',
  },
  card: {
    display: 'flex',
    gap: '1.25rem',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '1.5rem',
    marginBottom: '1rem',
    transition: 'border-color 0.2s',
  },
  cardLeft: {
    flexShrink: 0,
    paddingTop: '0.15rem',
  },
  cardIndex: {
    width: '2rem',
    height: '2rem',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--accent-secondary), var(--accent))',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.85rem',
    fontWeight: '700',
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '1rem',
    marginBottom: '0.75rem',
    flexWrap: 'wrap',
  },
  cardTitle: {
    fontSize: '1.15rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '0.4rem',
  },
  cardMeta: {
    display: 'flex',
    gap: '0.4rem',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  metaChip: {
    fontSize: '0.78rem',
    color: 'var(--text-secondary)',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: '999px',
    padding: '0.15rem 0.55rem',
    fontWeight: '500',
  },
  genreChip: {
    fontSize: '0.78rem',
    color: 'var(--accent-secondary)',
    background: 'rgba(108, 99, 255, 0.1)',
    border: '1px solid rgba(108, 99, 255, 0.25)',
    borderRadius: '999px',
    padding: '0.15rem 0.55rem',
    fontWeight: '500',
  },
  aiTag: {
    fontSize: '0.72rem',
    fontWeight: '700',
    letterSpacing: '0.04em',
    color: 'var(--accent)',
    background: 'rgba(229, 160, 13, 0.1)',
    border: '1px solid rgba(229, 160, 13, 0.25)',
    borderRadius: '6px',
    padding: '0.2rem 0.5rem',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  explanation: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    lineHeight: 1.75,
    marginBottom: '0.85rem',
  },
  watchlistRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  watchlistBtn: {
    fontSize: '0.82rem',
    padding: '0.35rem 0.85rem',
    flexShrink: 0,
  },
  watchlistErr: {
    fontSize: '0.8rem',
    color: 'var(--error, #e94560)',
  },
};
