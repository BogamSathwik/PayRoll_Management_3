import React, { useState, useEffect } from 'react';
import { checkHealth } from '../services/api';

export default function Header({ onToggleSidebar }) {
  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    online: false,
    message: 'Checking backend...'
  });

  useEffect(() => {
    let isMounted = true;

    const verifyBackend = async () => {
      try {
        const health = await checkHealth();
        if (isMounted) {
          if (health?.success) {
            setBackendStatus({
              checked: true,
              online: true,
              message: 'API & MySQL Connected'
            });
          } else {
            setBackendStatus({
              checked: true,
              online: false,
              message: health?.message || 'Database Disconnected'
            });
          }
        }
      } catch (err) {
        if (isMounted) {
          setBackendStatus({
            checked: true,
            online: false,
            message: 'Backend Offline'
          });
        }
      }
    };

    verifyBackend();

    // Periodic heartbeat check every 30 seconds
    const interval = setInterval(verifyBackend, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <header className="top-header">
      <div className="header-title-section">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          ☰
        </button>
        <h1>Payroll Management System</h1>
      </div>

      <div className="header-actions">
        <div className={`status-badge ${backendStatus.online ? '' : 'error'}`}>
          <span className={`status-dot ${backendStatus.online ? '' : 'error'}`}></span>
          <span>{backendStatus.message}</span>
        </div>
      </div>
    </header>
  );
}
