import React, { useEffect, useState } from 'react';
import { moviesAPI } from '../services/api';
import MovieCard from '../components/Movies/MovieCard';

export default function Home() {
  const [trending, setTrending] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([moviesAPI.trending(), moviesAPI.popular()])
      .then(([trendRes, popRes]) => {
        setTrending(trendRes.data.results?.slice(0, 8) || []);
        setPopular(popRes.data.results?.slice(0, 8) || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div style={{ padding: '2rem 0' }}>
      <section style={{ marginBottom: '3rem' }}>
        <div className="section-header">
          <h2 className="section-title">🔥 Trending This Week</h2>
        </div>
        <div className="grid-movies">
          {trending.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      <section>
        <div className="section-header">
          <h2 className="section-title">⭐ Popular Movies</h2>
        </div>
        <div className="grid-movies">
          {popular.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>
    </div>
  );
}
