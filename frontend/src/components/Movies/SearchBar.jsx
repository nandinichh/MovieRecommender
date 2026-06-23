import React, { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { moviesAPI, getPosterUrl } from '../../services/api';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);
  const navigate = useNavigate();

  const search = useCallback((q) => {
    if (!q.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await moviesAPI.search(q);
        setResults(res.data.results?.slice(0, 6) || []);
        setIsOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    search(val);
  };

  const handleSelect = (movie) => {
    setQuery('');
    setIsOpen(false);
    navigate(`/movie/${movie.id}`);
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.inputWrapper}>
        <span style={styles.icon}>🔍</span>
        <input
          type="text"
          value={query}
          onChange={handleChange}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder="Search movies..."
          style={styles.input}
        />
        {loading && <span style={styles.loadingDot}>•••</span>}
      </div>

      {isOpen && results.length > 0 && (
        <div style={styles.dropdown}>
          {results.map((movie) => (
            <div
              key={movie.id}
              style={styles.result}
              onMouseDown={() => handleSelect(movie)}
            >
              <img
                src={getPosterUrl(movie.poster_path, 'w92') || 'https://via.placeholder.com/46x69/1a1a2e/9ba3af?text=?'}
                alt={movie.title}
                style={styles.thumb}
              />
              <div>
                <p style={styles.resultTitle}>{movie.title}</p>
                <p style={styles.resultYear}>{movie.release_date?.split('-')[0] || 'Unknown'}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    position: 'relative',
    width: '320px',
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: '999px',
    padding: '0.4rem 1rem',
    gap: '0.5rem',
  },
  icon: {
    fontSize: '0.9rem',
    opacity: 0.6,
  },
  input: {
    background: 'none',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    flex: 1,
  },
  loadingDot: {
    color: 'var(--text-muted)',
    fontSize: '0.8rem',
    letterSpacing: '2px',
  },
  dropdown: {
    position: 'absolute',
    top: 'calc(100% + 0.5rem)',
    left: 0,
    right: 0,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow)',
    zIndex: 100,
    overflow: 'hidden',
  },
  result: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.6rem 1rem',
    cursor: 'pointer',
    transition: 'background 0.15s',
    ':hover': { background: 'var(--bg-hover)' },
  },
  thumb: {
    width: '38px',
    height: '57px',
    objectFit: 'cover',
    borderRadius: '4px',
    flexShrink: 0,
  },
  resultTitle: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: 'var(--text-primary)',
    lineHeight: 1.3,
  },
  resultYear: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
  },
};
