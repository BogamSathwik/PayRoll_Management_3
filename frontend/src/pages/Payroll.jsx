import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { runPayroll, getPayrollMonths } from '../services/api';
import { formatCurrency } from '../utils/formatters';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast from '../components/Toast';

export default function Payroll() {
  const navigate = useNavigate();

  // Period Selector State (Default to 2026-08)
  const [selectedMonth, setSelectedMonth] = useState('2026-08');
  const [monthError, setMonthError] = useState('');

  // Processed Months History
  const [processedMonths, setProcessedMonths] = useState([]);
  const [loadingMonths, setLoadingMonths] = useState(true);
  const [monthsError, setMonthsError] = useState(null);

  // Execution State
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [payrollResult, setPayrollResult] = useState(null);

  // Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4000);
  };

  // Fetch Processed Months
  const loadProcessedMonths = async () => {
    try {
      setLoadingMonths(true);
      setMonthsError(null);
      const res = await getPayrollMonths();
      if (res?.success) {
        setProcessedMonths(res.data || []);
      } else {
        setMonthsError(res?.message || 'Unable to load payroll months.');
      }
    } catch (err) {
      setMonthsError(err.message || 'Unable to load payroll months.');
    } finally {
      setLoadingMonths(false);
    }
  };

  useEffect(() => {
    loadProcessedMonths();
  }, []);

  // Format YYYY-MM to Month Name Year (e.g. 2026-08 -> August 2026)
  const formatMonthName = (monthStr) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  // Open Confirmation
  const handleOpenConfirm = () => {
    if (!selectedMonth || !selectedMonth.trim()) {
      setMonthError('Please select a payroll month.');
      return;
    }
    setMonthError('');
    setIsConfirmOpen(true);
  };

  // Execute Payroll API
  const handleExecutePayroll = async () => {
    try {
      setProcessing(true);
      setIsConfirmOpen(false);

      const res = await runPayroll(selectedMonth);
      if (res?.success) {
        setPayrollResult(res.data);
        if (res.data.employees_processed > 0) {
          showToast(`Payroll processed successfully for ${formatMonthName(selectedMonth)}.`);
        } else if (res.data.employees_skipped > 0) {
          showToast(`Payroll already processed for ${formatMonthName(selectedMonth)}. No new payslips were generated.`, 'success');
        } else {
          showToast(`Payroll run completed for ${formatMonthName(selectedMonth)}.`);
        }
        await loadProcessedMonths();
      } else {
        showToast(res?.message || 'Unable to process payroll.', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Unable to process payroll.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="payroll-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Page Header */}
      <div className="page-header">
        <h2 className="page-title">Run Payroll</h2>
        <p className="page-subtitle">
          Process automated monthly payroll and generate official payslips for all active workforce.
        </p>
      </div>

      {/* Payroll Period Card */}
      <div className="payroll-period-card">
        <div className="period-control-group">
          <div className="month-input-wrapper">
            <label
              htmlFor="payroll-month-input"
              style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}
            >
              Select Payroll Period:
            </label>
            <input
              id="payroll-month-input"
              type="month"
              className={`form-control ${monthError ? 'error' : ''}`}
              style={{ width: '220px', fontWeight: 600 }}
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                if (monthError) setMonthError('');
              }}
              disabled={processing}
            />
            {monthError && <div className="error-text">{monthError}</div>}
          </div>

          <div style={{ alignSelf: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenConfirm}
              disabled={processing}
            >
              {processing ? (
                <span>⚙️ Processing Payroll...</span>
              ) : (
                <span>🚀 Run Payroll for {formatMonthName(selectedMonth)}</span>
              )}
            </button>
          </div>
        </div>

        <div>
          <span className="badge badge-info">Active Cycle: {selectedMonth}</span>
        </div>
      </div>

      {/* Execution Result Summary Card (Shown when a payroll run has completed) */}
      {payrollResult && (
        <div className="payroll-result-card">
          <div className="result-header">
            <div>
              <h3 className="card-title" style={{ marginBottom: '4px' }}>
                Payroll Processing Summary — {formatMonthName(payrollResult.month_year)}
              </h3>
              <p className="card-description">
                Official backend calculation summary for period <span className="month-badge">{payrollResult.month_year}</span>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/payslips')}
            >
              📄 View Payslips
            </button>
          </div>

          {/* Metrics Grid */}
          <div className="payroll-metrics-grid">
            <div className="payroll-metric-box">
              <div className="payroll-metric-label">Employees Processed</div>
              <div className="payroll-metric-val success">
                {payrollResult.employees_processed ?? 0}
              </div>
            </div>

            <div className="payroll-metric-box">
              <div className="payroll-metric-label">Employees Skipped</div>
              <div className={`payroll-metric-val ${payrollResult.employees_skipped > 0 ? 'warning' : ''}`}>
                {payrollResult.employees_skipped ?? 0}
              </div>
            </div>

            <div className="payroll-metric-box">
              <div className="payroll-metric-label">Total Basic Salary</div>
              <div className="payroll-metric-val">
                {formatCurrency(payrollResult.total_basic_salary || 0)}
              </div>
            </div>

            <div className="payroll-metric-box">
              <div className="payroll-metric-label">Total Allowances</div>
              <div className="payroll-metric-val" style={{ color: '#047857' }}>
                +{formatCurrency(payrollResult.total_allowances || 0)}
              </div>
            </div>

            <div className="payroll-metric-box">
              <div className="payroll-metric-label">Total Deductions</div>
              <div className="payroll-metric-val" style={{ color: '#b91c1c' }}>
                -{formatCurrency(payrollResult.total_deductions || 0)}
              </div>
            </div>

            <div className="payroll-metric-box" style={{ backgroundColor: '#eef2ff', borderColor: '#c7d2fe' }}>
              <div className="payroll-metric-label" style={{ color: '#3730a3' }}>Total Net Salary</div>
              <div className="payroll-metric-val primary">
                {formatCurrency(payrollResult.total_net_salary || 0)}
              </div>
            </div>
          </div>

          {/* Skipped / Duplicate Employees Notice */}
          {payrollResult.skipped_employees && payrollResult.skipped_employees.length > 0 && (
            <div className="skipped-employees-box">
              <div className="skipped-header">
                <span>ℹ️ Notice: Skipped Employees ({payrollResult.skipped_employees.length})</span>
              </div>
              <p style={{ fontSize: '13px', color: '#92400e', marginBottom: '12px' }}>
                The following employees were skipped during this cycle because payslips were already generated or salary structures were unconfigured:
              </p>
              <div>
                {payrollResult.skipped_employees.map((skipped, idx) => (
                  <div key={idx} className="skipped-item">
                    <span className="skipped-name">
                      {skipped.employee_name || `Employee #${skipped.employee_id}`}
                    </span>
                    <span className="skipped-reason">
                      ⚠️ {skipped.reason || 'Payslip already generated for this month'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* History / Processed Months Table */}
      <div className="table-card">
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 className="card-title" style={{ fontSize: '16px', marginBottom: '2px' }}>
              Processed Payroll Cycles
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Historical record of finalized and active monthly payroll batches.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={loadProcessedMonths}
            disabled={loadingMonths}
          >
            🔄 Refresh
          </button>
        </div>

        {loadingMonths ? (
          <div style={{ padding: '24px' }}>
            <div className="skeleton-box" style={{ width: '100%', height: '36px', marginBottom: '12px' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '36px' }}></div>
          </div>
        ) : monthsError ? (
          <div className="state-panel">
            <div className="state-icon">⚠️</div>
            <div className="state-title">Unable to load payroll history</div>
            <div className="state-desc">{monthsError}</div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={loadProcessedMonths}
            >
              Retry
            </button>
          </div>
        ) : processedMonths.length === 0 ? (
          <div className="state-panel">
            <div className="state-icon">📅</div>
            <div className="state-title">No Payroll Months Processed</div>
            <div className="state-desc">
              No monthly payroll batches have been executed yet. Select a month above and click "Run Payroll" to initiate your first cycle.
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payroll Month</th>
                  <th>Formatted Period</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {processedMonths.map((m) => (
                  <tr key={m.id || m.month_year}>
                    <td>
                      <span className="month-badge">{m.month_year}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {formatMonthName(m.month_year)}
                    </td>
                    <td>
                      <span className="status-pill active">
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: '#10b981'
                          }}
                        ></span>
                        {m.is_closed ? 'Closed' : 'Processed'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn-icon-action"
                        onClick={() => navigate('/payslips')}
                        title="View Generated Payslips"
                      >
                        📄 View Payslips
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Execution Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={`Run Payroll for ${formatMonthName(selectedMonth)}?`}
        message="Are you sure you want to execute monthly payroll calculation for this period?"
        detailText={`Period: ${selectedMonth} (${formatMonthName(selectedMonth)})`}
        noteText="This will generate payslips for all eligible active employees. Existing payslips will not be duplicated."
        confirmText="Run Payroll"
        cancelText="Cancel"
        onConfirm={handleExecutePayroll}
        onCancel={() => setIsConfirmOpen(false)}
        loading={processing}
        variant="primary"
      />
    </div>
  );
}
