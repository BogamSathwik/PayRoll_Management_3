import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEmployees, getPayslips, getPayrollMonths } from '../services/api';
import { formatCurrency } from '../utils/formatters';

export default function Dashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [metrics, setMetrics] = useState({
    totalEmployees: null,
    activeEmployees: null,
    inactiveEmployees: null,
    currentPayrollMonth: null,
    currentNetSalary: null,
    latestMonthBreakdown: {
      basicSalary: 0,
      totalAllowances: 0,
      totalDeductions: 0,
      netSalary: 0
    }
  });

  const [recentPayslips, setRecentPayslips] = useState([]);

  // Time-aware greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // Format YYYY-MM to Month Name Year (e.g. 2026-08 -> August 2026)
  const formatMonthName = (monthStr) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr || '—';
    const [year, month] = monthStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  // Load Dashboard Data
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [empRes, monthsRes, payslipsRes] = await Promise.all([
        getEmployees(),
        getPayrollMonths(),
        getPayslips()
      ]);

      // 1. Employee Metrics
      const employees = empRes?.success ? empRes.data || [] : [];
      const totalEmp = employees.length;
      const activeEmp = employees.filter((e) => e.status === 'ACTIVE').length;
      const inactiveEmp = employees.filter((e) => e.status === 'INACTIVE').length;

      // 2. Processed Months
      const months = monthsRes?.success ? monthsRes.data || [] : [];
      const latestMonthStr = months.length > 0 ? months[0].month_year : null;

      // 3. Payslips
      const allPayslips = payslipsRes?.success ? payslipsRes.data || [] : [];
      setRecentPayslips(allPayslips.slice(0, 5));

      // Calculate totals for the latest month
      let latestBasic = 0;
      let latestAllowances = 0;
      let latestDeductions = 0;
      let latestNet = 0;

      if (latestMonthStr) {
        const latestMonthPayslips = allPayslips.filter((p) => p.month_year === latestMonthStr);
        latestBasic = latestMonthPayslips.reduce((acc, p) => acc + (Number(p.basic_salary) || 0), 0);
        latestAllowances = latestMonthPayslips.reduce((acc, p) => acc + (Number(p.total_allowances) || 0), 0);
        latestDeductions = latestMonthPayslips.reduce((acc, p) => acc + (Number(p.total_deductions) || 0), 0);
        latestNet = latestMonthPayslips.reduce((acc, p) => acc + (Number(p.net_salary) || 0), 0);
      }

      setMetrics({
        totalEmployees: totalEmp,
        activeEmployees: activeEmp,
        inactiveEmployees: inactiveEmp,
        currentPayrollMonth: latestMonthStr,
        currentNetSalary: latestNet,
        latestMonthBreakdown: {
          basicSalary: latestBasic,
          totalAllowances: latestAllowances,
          totalDeductions: latestDeductions,
          netSalary: latestNet
        }
      });
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const metricCards = [
    {
      title: 'Total Employees',
      value: loading ? null : metrics.totalEmployees,
      icon: '👥',
      subtext: 'Registered workforce'
    },
    {
      title: 'Active Employees',
      value: loading ? null : metrics.activeEmployees,
      icon: '✅',
      subtext: 'Eligible for payroll'
    },
    {
      title: 'Current Payroll',
      value: loading
        ? null
        : metrics.currentPayrollMonth
        ? formatMonthName(metrics.currentPayrollMonth)
        : 'None',
      icon: '📅',
      subtext: 'Latest processed cycle'
    },
    {
      title: 'Total Net Salary',
      value: loading ? null : formatCurrency(metrics.currentNetSalary || 0),
      icon: '💳',
      subtext: 'Latest payroll cycle'
    }
  ];

  const quickActions = [
    {
      title: 'Add Employee',
      desc: 'Register new workforce profile',
      icon: '👥',
      path: '/employees'
    },
    {
      title: 'Manage Salaries',
      desc: 'Configure allowances & deductions',
      icon: '💼',
      path: '/salary-structures'
    },
    {
      title: 'Run Payroll',
      desc: 'Execute monthly salary calculations',
      icon: '⚙️',
      path: '/payroll'
    },
    {
      title: 'View Payslips',
      desc: 'Browse generated payslip archive',
      icon: '📄',
      path: '/payslips'
    }
  ];

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <h2 className="page-title">{getGreeting()}, Admin</h2>
        <p className="page-subtitle">
          Real-time summary of workforce metrics and monthly payroll operations.
        </p>
      </div>

      {error ? (
        <div className="card state-panel">
          <div className="state-icon">⚠️</div>
          <div className="state-title">Unable to load dashboard data</div>
          <div className="state-desc">{error}</div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadDashboardData}
          >
            🔄 Retry
          </button>
        </div>
      ) : (
        <>
          {/* 4 Metric Cards */}
          <div className="metrics-grid">
            {metricCards.map((card, index) => (
              <div key={index} className="metric-card">
                <div className="metric-header">
                  <span className="metric-title">{card.title}</span>
                  <div className="metric-icon-box">{card.icon}</div>
                </div>
                {loading ? (
                  <div className="skeleton-box" style={{ width: '60%', height: '34px', margin: '4px 0' }}></div>
                ) : (
                  <div className="metric-value">{card.value}</div>
                )}
                <div className="metric-footer">{card.subtext}</div>
              </div>
            ))}
          </div>

          {/* Main Dashboard Layout */}
          <div className="dashboard-main-grid">
            {/* Left: Recent Payroll Table */}
            <div className="table-card">
              <div
                style={{
                  padding: '20px 24px',
                  borderBottom: '1px solid var(--border-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <h3 className="card-title" style={{ fontSize: '16px', marginBottom: '2px' }}>
                    Recent Payroll
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Latest disbursed payslips and employee salary records.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => navigate('/payslips')}
                >
                  View All →
                </button>
              </div>

              {loading ? (
                <div style={{ padding: '24px' }}>
                  <div className="skeleton-box" style={{ width: '100%', height: '36px', marginBottom: '12px' }}></div>
                  <div className="skeleton-box" style={{ width: '100%', height: '36px' }}></div>
                </div>
              ) : recentPayslips.length === 0 ? (
                <div className="state-panel">
                  <div className="state-icon">📄</div>
                  <div className="state-title">No payroll processed yet</div>
                  <div className="state-desc">
                    Generate monthly payroll to disburse salaries and create employee payslips.
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate('/payroll')}
                  >
                    🚀 Run Payroll
                  </button>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Month</th>
                        <th>Net Salary</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentPayslips.map((ps) => (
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
                          <td>
                            <span className="net-salary-cell">
                              {formatCurrency(ps.net_salary)}
                            </span>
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
                              Processed
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="btn btn-sm btn-icon-action"
                              onClick={() => navigate(`/payslips/${ps.id}`)}
                              title="View Payslip"
                            >
                              📄 View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right Column: Breakdown & Quick Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Latest Payroll Breakdown Card */}
              <div className="card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <h3 className="card-title" style={{ fontSize: '16px', margin: 0 }}>
                    Payroll Breakdown
                  </h3>
                  <span className="badge badge-info">
                    {metrics.currentPayrollMonth
                      ? formatMonthName(metrics.currentPayrollMonth)
                      : 'Active'}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Total financial disbursement for the latest cycle.
                </p>

                {loading ? (
                  <div style={{ marginTop: '16px' }}>
                    <div className="skeleton-box" style={{ width: '100%', height: '24px', marginBottom: '8px' }}></div>
                    <div className="skeleton-box" style={{ width: '100%', height: '24px', marginBottom: '8px' }}></div>
                    <div className="skeleton-box" style={{ width: '100%', height: '40px' }}></div>
                  </div>
                ) : (
                  <div className="dashboard-breakdown-list">
                    <div className="breakdown-row-item">
                      <span>Total Basic Salary</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {formatCurrency(metrics.latestMonthBreakdown.basicSalary)}
                      </span>
                    </div>

                    <div className="breakdown-row-item">
                      <span>Total Allowances</span>
                      <span style={{ fontWeight: 600, color: '#047857' }}>
                        +{formatCurrency(metrics.latestMonthBreakdown.totalAllowances)}
                      </span>
                    </div>

                    <div className="breakdown-row-item">
                      <span>Total Deductions</span>
                      <span style={{ fontWeight: 600, color: '#b91c1c' }}>
                        -{formatCurrency(metrics.latestMonthBreakdown.totalDeductions)}
                      </span>
                    </div>

                    <div className="breakdown-row-item highlight-net">
                      <span>Total Net Disbursed</span>
                      <span>{formatCurrency(metrics.latestMonthBreakdown.netSalary)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Actions Panel */}
              <div className="card" style={{ padding: '24px' }}>
                <h3 className="card-title" style={{ fontSize: '16px', marginBottom: '4px' }}>
                  Quick Actions
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Frequently used administrative workflows.
                </p>

                <div className="quick-actions-grid">
                  {quickActions.map((action, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="quick-action-card"
                      onClick={() => navigate(action.path)}
                    >
                      <div className="quick-action-icon">{action.icon}</div>
                      <div className="quick-action-title">{action.title}</div>
                      <div className="quick-action-desc">{action.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
