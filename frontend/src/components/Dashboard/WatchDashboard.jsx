import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { recommendationsAPI } from '../../services/api';

const COLORS = ['#e94560', '#6c63ff', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#14b8a6'];

function StatCard({ label, value, sub }) {
  return (
    <div style={statStyles.card}>
      <p style={statStyles.value}>{value}</p>
      <p style={statStyles.label}>{label}</p>
      {sub && <p style={statStyles.sub}>{sub}</p>}
    </div>
  );
}

const statStyles = {
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '1.25rem',
    textAlign: 'center',
  },
  value: {
    fontSize: '2rem',
    fontWeight: '800',
    color: 'var(--accent)',
    lineHeight: 1,
    marginBottom: '0.3rem',
  },
  label: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  sub: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '0.2rem',
  },
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</strong>
        </p>
      ))}
    </div>
  );
};

export default function WatchDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    recommendationsAPI.stats()
      .then((res) => setStats(res.data))
      .catch(() => setError('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;

  const totalMovies = stats.ratingDistribution.reduce((s, r) => s + parseInt(r.count), 0);
  const totalMinutes = stats.monthlyActivity.reduce((s, m) => s + parseInt(m.total_minutes || 0), 0);
  const avgRating = totalMovies > 0
    ? (stats.ratingDistribution.reduce((s, r) => s + parseFloat(r.rating) * parseInt(r.count), 0) / totalMovies).toFixed(1)
    : 0;

  const monthlyData = [...stats.monthlyActivity].reverse().map((m) => ({
    month: new Date(m.month).toLocaleDateString('en', { month: 'short', year: '2-digit' }),
    watched: parseInt(m.movies_watched),
    avgRating: parseFloat(m.avg_rating || 0).toFixed(1),
    hours: Math.round(parseInt(m.total_minutes || 0) / 60),
  }));

  const ratingData = stats.ratingDistribution.map((r) => ({
    rating: `${r.rating}★`,
    count: parseInt(r.count),
  }));

  const genreData = stats.genreBreakdown.map((g) => ({
    genre: g.genre_name,
    count: parseInt(g.count),
    avgRating: parseFloat(g.avg_rating || 0).toFixed(1),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
        <StatCard label="Movies Watched" value={totalMovies} />
        <StatCard label="Hours Watched" value={Math.round(totalMinutes / 60)} sub={`${totalMinutes} mins total`} />
        <StatCard label="Avg Rating" value={`${avgRating}★`} />
        <StatCard label="Genres Explored" value={stats.genreBreakdown.length} />
      </div>

      {monthlyData.length > 0 && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: '700' }}>Monthly Activity</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyData} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }} />
              <Bar dataKey="watched" name="Movies" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="hours" name="Hours" fill="var(--accent-secondary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        {ratingData.length > 0 && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: '700' }}>Rating Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ratingData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="rating" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Movies" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {genreData.length > 0 && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: '700' }}>Genre Breakdown</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={genreData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="count"
                  nameKey="genre"
                  label={({ genre, percent }) => `${genre} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {genreData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {monthlyData.length > 1 && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: '700' }}>Rating Trend Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
              <YAxis domain={[0, 5]} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="avgRating" name="Avg Rating" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {genreData.length > 2 && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: '700' }}>Genre Rating Radar</h3>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={genreData.slice(0, 8)}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="genre" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Radar name="Avg Rating" dataKey="avgRating" stroke="var(--accent-secondary)" fill="var(--accent-secondary)" fillOpacity={0.3} />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
