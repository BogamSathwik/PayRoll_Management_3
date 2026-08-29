import React, { useState, useEffect, useMemo } from 'react';
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee
} from '../services/api';
import { formatDate } from '../utils/formatters';
import EmployeeModal from '../components/EmployeeModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast from '../components/Toast';

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Delete Dialog State
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);

  // Toast Notification State
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4000);
  };

  // Fetch Employees
  const loadEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getEmployees();
      if (res?.success) {
        setEmployees(res.data || []);
      } else {
        setError(res?.message || 'Unable to load employees.');
      }
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  // Filtered Employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // Status Filter
      if (statusFilter !== 'ALL' && emp.status !== statusFilter) {
        return false;
      }

      // Search Filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase().trim();
        const matchName = emp.name?.toLowerCase().includes(query);
        const matchDesignation = emp.designation?.toLowerCase().includes(query);
        const matchDepartment = emp.department?.toLowerCase().includes(query);
        return matchName || matchDesignation || matchDepartment;
      }

      return true;
    });
  }, [employees, searchTerm, statusFilter]);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setModalMode('add');
    setSelectedEmployee(null);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (emp) => {
    setModalMode('edit');
    setSelectedEmployee(emp);
    setIsModalOpen(true);
  };

  // Submit Modal (Create or Update)
  const handleModalSubmit = async (payload) => {
    try {
      setActionLoading(true);
      if (modalMode === 'add') {
        const res = await createEmployee(payload);
        if (res?.success) {
          showToast(`Employee "${payload.name}" created successfully.`);
          setIsModalOpen(false);
          await loadEmployees();
        }
      } else if (modalMode === 'edit' && selectedEmployee) {
        const res = await updateEmployee(selectedEmployee.id, payload);
        if (res?.success) {
          showToast(`Employee "${payload.name}" updated successfully.`);
          setIsModalOpen(false);
          await loadEmployees();
        }
      }
    } catch (err) {
      showToast(err.message || 'Failed to save employee profile.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Open Delete Dialog
  const handleOpenDeleteDialog = (emp) => {
    setEmployeeToDelete(emp);
    setIsDeleteDialogOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!employeeToDelete) return;
    try {
      setActionLoading(true);
      const res = await deleteEmployee(employeeToDelete.id);
      if (res?.success) {
        showToast(`Employee "${employeeToDelete.name}" deleted successfully.`);
        setIsDeleteDialogOpen(false);
        setEmployeeToDelete(null);
        await loadEmployees();
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete employee.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Helper to extract initials
  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  };

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Page Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 className="page-title">Employees</h2>
          <p className="page-subtitle">
            Manage your organization's workforce and employee profiles.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleOpenCreateModal}
        >
          <span style={{ fontSize: '16px' }}>+</span>
          <span>Add Employee</span>
        </button>
      </div>

      {/* Toolbar: Search and Status Filters */}
      <div className="toolbar">
        <div className="search-box-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search employees by name, designation, or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <button
            type="button"
            className={`filter-btn ${statusFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setStatusFilter('ALL')}
          >
            All ({employees.length})
          </button>
          <button
            type="button"
            className={`filter-btn ${statusFilter === 'ACTIVE' ? 'active' : ''}`}
            onClick={() => setStatusFilter('ACTIVE')}
          >
            Active ({employees.filter((e) => e.status === 'ACTIVE').length})
          </button>
          <button
            type="button"
            className={`filter-btn ${statusFilter === 'INACTIVE' ? 'active' : ''}`}
            onClick={() => setStatusFilter('INACTIVE')}
          >
            Inactive ({employees.filter((e) => e.status === 'INACTIVE').length})
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="table-card">
        {loading ? (
          <div style={{ padding: '24px' }}>
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px 0',
                  borderBottom: '1px solid var(--border-subtle)'
                }}
              >
                <div
                  className="skeleton-box"
                  style={{ width: '36px', height: '36px', borderRadius: '50%' }}
                ></div>
                <div style={{ flex: 1 }}>
                  <div className="skeleton-box" style={{ width: '180px', height: '14px', marginBottom: '6px' }}></div>
                  <div className="skeleton-box" style={{ width: '100px', height: '10px' }}></div>
                </div>
                <div className="skeleton-box" style={{ width: '120px', height: '14px' }}></div>
                <div className="skeleton-box" style={{ width: '100px', height: '14px' }}></div>
                <div className="skeleton-box" style={{ width: '70px', height: '22px', borderRadius: '9999px' }}></div>
                <div className="skeleton-box" style={{ width: '100px', height: '28px' }}></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="state-panel">
            <div className="state-icon">⚠️</div>
            <div className="state-title">Unable to load employees</div>
            <div className="state-desc">{error}</div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={loadEmployees}
            >
              🔄 Retry
            </button>
          </div>
        ) : employees.length === 0 ? (
          <div className="state-panel">
            <div className="state-icon">👥</div>
            <div className="state-title">No employees found</div>
            <div className="state-desc">
              Your organization currently has no registered employees in the system. Get started by adding your first employee profile.
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreateModal}
            >
              + Add Employee
            </button>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="state-panel">
            <div className="state-icon">🔍</div>
            <div className="state-title">No matching employees</div>
            <div className="state-desc">
              No employees matched your current search term "{searchTerm}" or selected status filter.
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ALL');
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Designation</th>
                  <th>Department</th>
                  <th>Join Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <div className="employee-cell">
                        <div className="employee-avatar">
                          {getInitials(emp.name)}
                        </div>
                        <div>
                          <div className="employee-name">{emp.name}</div>
                          <div className="employee-id-sub">EMP ID: #{emp.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>{emp.designation || '—'}</td>
                    <td>{emp.department || '—'}</td>
                    <td>{formatDate(emp.join_date)}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          emp.status === 'ACTIVE' ? 'active' : 'inactive'
                        }`}
                      >
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor:
                              emp.status === 'ACTIVE' ? '#10b981' : '#94a3b8'
                          }}
                        ></span>
                        {emp.status}
                      </span>
                    </td>
                    <td>
                      <div
                        className="actions-cell"
                        style={{ justifyContent: 'flex-end' }}
                      >
                        <button
                          type="button"
                          className="btn-icon-action"
                          onClick={() => handleOpenEditModal(emp)}
                          title="Edit Employee"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          type="button"
                          className="btn-icon-action danger"
                          onClick={() => handleOpenDeleteDialog(emp)}
                          title="Delete Employee"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      <EmployeeModal
        isOpen={isModalOpen}
        mode={modalMode}
        initialData={selectedEmployee}
        onSubmit={handleModalSubmit}
        onClose={() => setIsModalOpen(false)}
        loading={actionLoading}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        title="Delete Employee"
        message="Are you sure you want to delete this employee? This will permanently remove the employee profile."
        detailText={employeeToDelete ? `Employee: ${employeeToDelete.name} (#${employeeToDelete.id})` : ''}
        confirmText="Delete Employee"
        cancelText="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsDeleteDialogOpen(false);
          setEmployeeToDelete(null);
        }}
        loading={actionLoading}
        variant="danger"
      />
    </div>
  );
}
