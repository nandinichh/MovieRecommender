import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import SearchBar from '../Movies/SearchBar';

const NAV_LINKS = [
  { to: '/', label: 'Discover' },
  { to: '/recommendations', label: 'For You' },
  { to: '/my-movies', label: 'My Movies' },
  { to: '/dashboard', label: 'Dashboard' },
];

export default function Navbar() {
  const { user, logout, isGuest } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <div style={styles.inner}>
        <Link to="/" style={styles.logo}>CineMatch</Link>

        <div style={styles.links}>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              style={{
                ...styles.link,
                ...(location.pathname === link.to ? styles.linkActive : {}),
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div style={styles.right}>
          <SearchBar />
          <div style={styles.userMenu}>
            {isGuest && (
              <span style={styles.demoBadge}>Demo</span>
            )}
            <span style={styles.username}>{isGuest ? 'Guest' : user?.username}</span>
            <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '0.4rem 0.9rem' }}>
              {isGuest ? 'Sign up' : 'Sign out'}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    background: 'rgba(22, 33, 62, 0.95)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky',
    top: 0,
    zIndex: 50,
  },
  inner: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 1.5rem',
    height: '64px',
    display: 'flex',
    alignItems: 'center',
    gap: '2rem',
  },
  logo: {
    fontSize: '1.4rem',
    fontWeight: '800',
    color: 'var(--accent)',
    flexShrink: 0,
    letterSpacing: '-0.02em',
  },
  links: {
    display: 'flex',
    gap: '0.25rem',
    flex: 1,
  },
  link: {
    padding: '0.4rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
    transition: 'color 0.15s, background 0.15s',
  },
  linkActive: {
    color: 'var(--text-primary)',
    background: 'var(--bg-hover)',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexShrink: 0,
  },
  userMenu: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  username: {
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  demoBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    letterSpacing: '0.05em',
    color: 'var(--accent)',
    background: 'rgba(229, 160, 13, 0.12)',
    border: '1px solid rgba(229, 160, 13, 0.3)',
    borderRadius: '4px',
    padding: '0.15rem 0.4rem',
  },
};
