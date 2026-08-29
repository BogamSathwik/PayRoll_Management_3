import React, { useState, useEffect } from 'react';

export default function EmployeeModal({
  isOpen,
  mode = 'add', // 'add' | 'edit'
  initialData = null,
  onSubmit,
  onClose,
  loading = false
}) {
  const [formData, setFormData] = useState({
    name: '',
    designation: '',
    department: '',
    join_date: '',
    status: 'ACTIVE'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && initialData) {
        setFormData({
          name: initialData.name || '',
          designation: initialData.designation || '',
          department: initialData.department || '',
          join_date: initialData.join_date ? initialData.join_date.split('T')[0] : '',
          status: initialData.status || 'ACTIVE'
        });
      } else {
        setFormData({
          name: '',
          designation: '',
          department: '',
          join_date: '',
          status: 'ACTIVE'
        });
      }
      setErrors({});
    }
  }, [isOpen, mode, initialData]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name || !formData.name.trim()) {
      newErrors.name = 'Employee name is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      name: formData.name.trim(),
      designation: formData.designation ? formData.designation.trim() : null,
      department: formData.department ? formData.department.trim() : null,
      join_date: formData.join_date || null,
      status: formData.status || 'ACTIVE'
    });
  };

  return (
    <div className="modal-backdrop" onClick={loading ? undefined : onClose}>
      <div
        className="modal-dialog"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h3 className="modal-title">
            {mode === 'edit' ? 'Edit Employee Profile' : 'Add New Employee'}
          </h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="emp-name">
                Full Name <span className="required">*</span>
              </label>
              <input
                id="emp-name"
                name="name"
                type="text"
                className={`form-control ${errors.name ? 'error' : ''}`}
                placeholder="e.g. Rahul Kumar"
                value={formData.name}
                onChange={handleChange}
                disabled={loading}
                autoFocus
              />
              {errors.name && <div className="error-text">{errors.name}</div>}
            </div>

            {/* Designation */}
            <div className="form-group">
              <label className="form-label" htmlFor="emp-designation">
                Designation
              </label>
              <input
                id="emp-designation"
                name="designation"
                type="text"
                className="form-control"
                placeholder="e.g. Software Engineer, HR Specialist"
                value={formData.designation}
                onChange={handleChange}
                disabled={loading}
              />
            </div>

            {/* Department */}
            <div className="form-group">
              <label className="form-label" htmlFor="emp-department">
                Department
              </label>
              <input
                id="emp-department"
                name="department"
                type="text"
                className="form-control"
                placeholder="e.g. Engineering, Human Resources, Finance"
                value={formData.department}
                onChange={handleChange}
                disabled={loading}
              />
            </div>

            {/* Join Date & Status in 2-column layout */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="emp-join-date">
                  Join Date
                </label>
                <input
                  id="emp-join-date"
                  name="join_date"
                  type="date"
                  className="form-control"
                  value={formData.join_date}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="emp-status">
                  Employment Status
                </label>
                <select
                  id="emp-status"
                  name="status"
                  className="form-control"
                  value={formData.status}
                  onChange={handleChange}
                  disabled={loading}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? (
                <span>Saving...</span>
              ) : mode === 'edit' ? (
                'Update Employee'
              ) : (
                'Create Employee'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
