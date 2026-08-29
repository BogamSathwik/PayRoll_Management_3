import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <h2 style={{ fontSize: '48px', fontWeight: '800', color: 'var(--color-primary)' }}>404</h2>
      <p style={{ fontSize: '18px', color: 'var(--text-muted)', margin: '12px 0 24px' }}>
        Page Not Found
      </p>
      <Link
        to="/dashboard"
        style={{
          display: 'inline-block',
          backgroundColor: 'var(--color-primary)',
          color: 'white',
          padding: '10px 20px',
          borderRadius: 'var(--radius-md)',
          fontWeight: '600'
        }}
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
