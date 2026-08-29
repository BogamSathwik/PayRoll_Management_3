import React from 'react';
import { NavLink } from 'react-router-dom';

const navigationLinks = [
  { name: 'Dashboard', path: '/dashboard', icon: '📊' },
  { name: 'Employees', path: '/employees', icon: '👥' },
  { name: 'Salary Structures', path: '/salary-structures', icon: '💼' },
  { name: 'Run Payroll', path: '/payroll', icon: '⚡' },
  { name: 'Payslips', path: '/payslips', icon: '📄' }
];

export default function Sidebar({ isOpen = false, onClose }) {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            zIndex: 45
          }}
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo-icon">P</div>
          <div>
            <div className="sidebar-brand-title">PayFlow HR</div>
            <div className="sidebar-brand-sub">Payroll Management</div>
          </div>
          {isOpen && (
            <button
              type="button"
              onClick={onClose}
              style={{
                marginLeft: 'auto',
                color: 'white',
                fontSize: '18px',
                padding: '4px'
              }}
              aria-label="Close menu"
            >
              ✕
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          {navigationLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <span className="nav-icon">{link.icon}</span>
              <span>{link.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>Assessment 3 • v1.0.0</div>
          <div style={{ color: '#64748b', fontSize: '11px', marginTop: '2px' }}>
            MySQL + Express + React
          </div>
        </div>
      </aside>
    </>
  );
}
