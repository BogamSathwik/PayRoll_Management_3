import React, { useEffect } from 'react';

export default function ConfirmDialog({
  isOpen,
  title = 'Confirmation',
  message,
  detailText,
  noteText,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
  variant = 'danger' // 'danger' | 'primary'
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';

  return (
    <div className="modal-backdrop" onClick={loading ? undefined : onCancel}>
      <div
        className="modal-dialog"
        style={{ maxWidth: '460px' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h3
            className="modal-title"
            style={{ color: isDanger ? 'var(--color-danger)' : 'var(--color-primary)' }}
          >
            {isDanger ? '⚠️' : '⚡'} {title}
          </h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '10px' }}>
            {message}
          </p>
          {detailText && (
            <div
              style={{
                backgroundColor: isDanger ? '#fef2f2' : '#eef2ff',
                border: `1px solid ${isDanger ? '#fecaca' : '#c7d2fe'}`,
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                color: isDanger ? '#991b1b' : '#3730a3',
                fontWeight: '600',
                fontSize: '14px',
                marginBottom: '10px'
              }}
            >
              {detailText}
            </div>
          )}
          {noteText && (
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {noteText}
            </p>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${isDanger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
