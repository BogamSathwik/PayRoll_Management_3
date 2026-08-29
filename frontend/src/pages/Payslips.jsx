import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPayslips, getEmployees } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function Payslips() {
  const navigate = useNavigate();

  // Filter States
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');

  // Data States
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load Employees for Filter Dropdown
  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const res = await getEmployees();
        if (res?.success) {
          setEmployees(res.data || []);
        }
      } catch (e) {
        // Dropdown error handling
      }
    };
    loadEmployees();
  }, []);

  // Fetch Payslips (with backend filters)
  const fetchPayslips = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {};
      if (selectedEmployeeId) {
        params.employee_id = selectedEmployeeId;
      }
      if (selectedMonth) {
        params.month_year = selectedMonth;
      }

      const res = await getPayslips(params);
      if (res?.success) {
        setPayslips(res.data || []);
      } else {
        setError(res?.message || 'Unable to load payslips.');
      }
    } catch (err) {
      setError(err.message || 'Unable to load payslips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayslips();
  }, [selectedEmployeeId, selectedMonth]);

  // Clear Filters
  const handleClearFilters = () => {
    setSelectedEmployeeId('');
    setSelectedMonth('');
  };

  // Helper to format YYYY-MM to Month Name Year
  const formatMonthName = (monthStr) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  const hasActiveFilters = Boolean(selectedEmployeeId || selectedMonth);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <h2 className="page-title">Payslips</h2>
        <p className="page-subtitle">
          View, filter, and inspect generated monthly employee payslips.
        </p>
      </div>

      {/* Filter Toolbar Card */}
      <div className="card" style={{ padding: '20px 24px', marginBottom: '24px' }}>
        <div className="payslip-filters-bar">
          {/* Employee Filter */}
          <div style={{ flex: 1, minWidth: '220px', maxWidth: '320px' }}>
            <label
              htmlFor="filter-employee"
              style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}
            >
              Filter by Employee:
            </label>
            <select
              id="filter-employee"
              className="form-control"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
            >
              <option value="">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} (#{emp.id})
                </option>
              ))}
            </select>
          </div>

          {/* Month Filter */}
          <div style={{ minWidth: '180px' }}>
            <label
              htmlFor="filter-month"
              style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}
            >
              Filter by Month:
            </label>
            <input
              id="filter-month"
              type="month"
              className="form-control"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <div style={{ alignSelf: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClearFilters}
              >
                ✕ Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Payslips Table Card */}
      <div className="table-card">
        {loading ? (
          <div style={{ padding: '24px' }}>
            {[1, 2, 3].map((n) => (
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
                <div className="skeleton-box" style={{ width: '36px', height: '36px', borderRadius: '50%' }}></div>
                <div style={{ flex: 1 }}>
                  <div className="skeleton-box" style={{ width: '160px', height: '14px', marginBottom: '6px' }}></div>
                  <div className="skeleton-box" style={{ width: '100px', height: '10px' }}></div>
                </div>
                <div className="skeleton-box" style={{ width: '100px', height: '14px' }}></div>
                <div className="skeleton-box" style={{ width: '90px', height: '14px' }}></div>
                <div className="skeleton-box" style={{ width: '90px', height: '14px' }}></div>
                <div className="skeleton-box" style={{ width: '100px', height: '14px' }}></div>
                <div className="skeleton-box" style={{ width: '110px', height: '32px' }}></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="state-panel">
            <div className="state-icon">⚠️</div>
            <div className="state-title">Unable to load payslips</div>
            <div className="state-desc">{error}</div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchPayslips}
            >
              🔄 Retry
            </button>
          </div>
        ) : payslips.length === 0 ? (
          hasActiveFilters ? (
            <div className="state-panel">
              <div className="state-icon">🔍</div>
              <div className="state-title">No payslips match your filters</div>
              <div className="state-desc">
                There are no generated payslip records matching your selected employee or month criteria.
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClearFilters}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="state-panel">
              <div className="state-icon">📄</div>
              <div className="state-title">No payslips found</div>
              <div className="state-desc">
                Generate payroll to create official payslips for your workforce.
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/payroll')}
              >
                🚀 Go to Payroll
              </button>
            </div>
          )
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Month</th>
                  <th>Basic Salary</th>
                  <th>Allowances</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Generated</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {payslips.map((ps) => (
                  <tr key={ps.id}>
                    <td>
                      <div className="employee-cell">
                        <div className="employee-avatar">
                          {ps.employee_name
                            ?.split(' ')
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase() || 'E'}
                        </div>
                        <div>
                          <div className="employee-name">{ps.employee_name}</div>
                          <div className="employee-id-sub">{ps.designation || `EMP #${ps.employee_id}`}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatMonthName(ps.month_year)}
                    </td>
                    <td>{formatCurrency(ps.basic_salary)}</td>
                    <td style={{ color: '#047857' }}>+{formatCurrency(ps.total_allowances)}</td>
                    <td style={{ color: '#b91c1c' }}>-{formatCurrency(ps.total_deductions)}</td>
                    <td>
                      <span className="net-salary-cell">
                        {formatCurrency(ps.net_salary)}
                      </span>
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {ps.generated_at ? formatDate(ps.generated_at) : '—'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => navigate(`/payslips/${ps.id}`)}
                        title="View Detailed Payslip"
                      >
                        📄 View Payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
