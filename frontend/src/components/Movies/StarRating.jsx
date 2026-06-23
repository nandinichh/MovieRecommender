import React, { useState } from 'react';

export default function StarRating({ value = 0, onChange, size = '1.5rem', readonly = false }) {
  const [hover, setHover] = useState(0);
  const stars = [1, 2, 3, 4, 5];

  return (
    <div style={{ display: 'flex', gap: '0.2rem', alignItems: 'center' }}>
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => !readonly && onChange && onChange(star)}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => !readonly && setHover(0)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: readonly ? 'default' : 'pointer',
            fontSize: size,
            color: star <= (hover || value) ? '#f59e0b' : 'var(--border)',
            transition: 'color 0.1s, transform 0.1s',
            transform: !readonly && star <= hover ? 'scale(1.2)' : 'scale(1)',
          }}
        >
          ★
        </button>
      ))}
    </div>
  );
}
