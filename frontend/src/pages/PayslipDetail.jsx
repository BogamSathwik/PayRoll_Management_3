import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPayslipById, getSalaryStructure } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function PayslipDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [payslip, setPayslip] = useState(null);
  const [salaryStructure, setSalaryStructure] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPayslipData = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getPayslipById(id);
        if (res?.success && res.data) {
          setPayslip(res.data);

          // Optionally load individual component breakdown from salary structure
          try {
            const structRes = await getSalaryStructure(res.data.employee_id);
            if (structRes?.success && structRes.data) {
              setSalaryStructure(structRes.data);
            }
          } catch (e) {
            // Salary structure optional for breakdown
          }
        } else {
          setError(res?.message || 'Payslip not found.');
        }
      } catch (err) {
        if (err.status === 404) {
          setError('Payslip not found.');
        } else {
          setError(err.message || 'Unable to load payslip.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPayslipData();
  }, [id]);

  const formatMonthName = (monthStr) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="payslip-detail-container">
        <div className="payslip-paper">
          <div className="skeleton-box" style={{ width: '40%', height: '32px', marginBottom: '16px' }}></div>
          <div className="skeleton-box" style={{ width: '100%', height: '100px', marginBottom: '24px' }}></div>
          <div className="skeleton-box" style={{ width: '100%', height: '220px', marginBottom: '24px' }}></div>
          <div className="skeleton-box" style={{ width: '100%', height: '80px' }}></div>
        </div>
      </div>
    );
  }

  if (error || !payslip) {
    return (
      <div className="payslip-detail-container">
        <div className="card state-panel">
          <div className="state-icon">⚠️</div>
          <div className="state-title">{error || 'Payslip Not Found'}</div>
          <div className="state-desc">
            The requested payslip record #{id} does not exist or could not be loaded.
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/payslips')}
          >
            ← Back to Payslips
          </button>
        </div>
      </div>
    );
  }

  // Stored values from API
  const basicSalary = payslip.basic_salary;
  const totalAllowances = payslip.total_allowances;
  const totalDeductions = payslip.total_deductions;
  const netSalary = payslip.net_salary;
  const grossEarnings = basicSalary + totalAllowances;

  return (
    <div className="payslip-detail-container">
      {/* Top Action Bar (Hidden in Print Mode) */}
      <div className="payslip-top-actions no-print">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate('/payslips')}
        >
          ← Back to Payslips
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handlePrint}
        >
          🖨️ Print Payslip
        </button>
      </div>

      {/* Printable Payslip Document */}
      <div className="payslip-paper" id="printable-payslip">
        {/* Document Header */}
        <div className="payslip-header-bar">
          <div>
            <div className="payslip-brand-title">PAYFLOW HR</div>
            <div className="payslip-brand-sub">Assessment 3 Payroll Management</div>
          </div>
          <div className="payslip-doc-badge">
            <div className="payslip-doc-tag">PAYSLIP</div>
            <div className="payslip-month-tag">{formatMonthName(payslip.month_year)}</div>
          </div>
        </div>

        {/* Employee Information Grid */}
        <div className="payslip-emp-grid">
          <div className="emp-info-item">
            <span className="emp-info-label">Employee Name</span>
            <span className="emp-info-value">{payslip.employee_name}</span>
          </div>

          <div className="emp-info-item">
            <span className="emp-info-label">Designation</span>
            <span className="emp-info-value">{payslip.designation || '—'}</span>
          </div>

          <div className="emp-info-item">
            <span className="emp-info-label">Department</span>
            <span className="emp-info-value">{payslip.department || '—'}</span>
          </div>

          <div className="emp-info-item">
            <span className="emp-info-label">Employee ID</span>
            <span className="emp-info-value">EMP-#{payslip.employee_id}</span>
          </div>

          <div className="emp-info-item">
            <span className="emp-info-label">Payroll Period</span>
            <span className="emp-info-value">{formatMonthName(payslip.month_year)} ({payslip.month_year})</span>
          </div>

          <div className="emp-info-item">
            <span className="emp-info-label">Generated Date</span>
            <span className="emp-info-value">
              {payslip.generated_at ? formatDate(payslip.generated_at) : 'Official Finalized'}
            </span>
          </div>
        </div>

        {/* Earnings & Deductions Tables */}
        <div className="payslip-breakdown-grid">
          {/* Earnings Box */}
          <div className="breakdown-box">
            <div className="breakdown-header earnings">
              <span>Earnings</span>
              <span>Amount</span>
            </div>

            <div className="breakdown-rows-list">
              <div className="breakdown-item-row bold">
                <span>Basic Salary</span>
                <span>{formatCurrency(basicSalary)}</span>
              </div>

              {salaryStructure ? (
                <>
                  <div className="breakdown-item-row">
                    <span>House Rent Allowance (HRA)</span>
                    <span>{formatCurrency(salaryStructure.allowance_hra)}</span>
                  </div>
                  <div className="breakdown-item-row">
                    <span>Other Allowance</span>
                    <span>{formatCurrency(salaryStructure.allowance_other)}</span>
                  </div>
                </>
              ) : (
                <div className="breakdown-item-row">
                  <span>Total Allowances</span>
                  <span>{formatCurrency(totalAllowances)}</span>
                </div>
              )}
            </div>

            <div className="breakdown-subtotal-row" style={{ color: '#065f46' }}>
              <span>Total Earnings</span>
              <span>{formatCurrency(grossEarnings)}</span>
            </div>
          </div>

          {/* Deductions Box */}
          <div className="breakdown-box">
            <div className="breakdown-header deductions">
              <span>Deductions</span>
              <span>Amount</span>
            </div>

            <div className="breakdown-rows-list">
              {salaryStructure ? (
                <>
                  <div className="breakdown-item-row">
                    <span>Tax (TDS / Income Tax)</span>
                    <span>{formatCurrency(salaryStructure.deduction_tax)}</span>
                  </div>
                  <div className="breakdown-item-row">
                    <span>Provident Fund (PF)</span>
                    <span>{formatCurrency(salaryStructure.deduction_pf)}</span>
                  </div>
                  <div className="breakdown-item-row">
                    <span>Other Deductions</span>
                    <span>{formatCurrency(salaryStructure.deduction_other)}</span>
                  </div>
                </>
              ) : (
                <div className="breakdown-item-row">
                  <span>Total Deductions</span>
                  <span>{formatCurrency(totalDeductions)}</span>
                </div>
              )}
            </div>

            <div className="breakdown-subtotal-row" style={{ color: '#991b1b' }}>
              <span>Total Deductions</span>
              <span>{formatCurrency(totalDeductions)}</span>
            </div>
          </div>
        </div>

        {/* Net Salary Highlight Banner */}
        <div className="payslip-net-banner">
          <div className="net-label-col">
            <span className="net-title">NET DISBURSED SALARY</span>
            <span className="net-words-sub">Total Earnings ({formatCurrency(grossEarnings)}) minus Total Deductions ({formatCurrency(totalDeductions)})</span>
          </div>
          <div className="net-amount-big">
            {formatCurrency(netSalary)}
          </div>
        </div>

        {/* Document Footer */}
        <div className="payslip-doc-footer">
          <span>Payslip Ref: #{payslip.id} • Payroll Cycle: {payslip.month_year}</span>
          <span>System Verified • Computer Generated Payslip</span>
        </div>
      </div>
    </div>
  );
}
