import React, { useState, useEffect, useMemo } from 'react';
import {
  getEmployees,
  getSalaryStructure,
  createSalaryStructure,
  updateSalaryStructure
} from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import Toast from '../components/Toast';

export default function SalaryStructures() {
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeeError, setEmployeeError] = useState(null);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [salaryStructure, setSalaryStructure] = useState(null);
  const [structureNotFound, setStructureNotFound] = useState(false);
  const [loadingStructure, setLoadingStructure] = useState(false);

  const [formData, setFormData] = useState({
    basic_salary: '',
    allowance_hra: '',
    allowance_other: '',
    deduction_tax: '',
    deduction_pf: '',
    deduction_other: '',
    effective_from: ''
  });

  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4000);
  };

  // Load all employees for selector
  const loadEmployeesList = async () => {
    try {
      setLoadingEmployees(true);
      setEmployeeError(null);
      const res = await getEmployees();
      if (res?.success) {
        const empList = res.data || [];
        setEmployees(empList);
        if (empList.length > 0 && !selectedEmployeeId) {
          setSelectedEmployeeId(String(empList[0].id));
        }
      } else {
        setEmployeeError(res?.message || 'Unable to load employees.');
      }
    } catch (err) {
      setEmployeeError(err.message || 'Unable to load employees.');
    } finally {
      setLoadingEmployees(false);
    }
  };

  useEffect(() => {
    loadEmployeesList();
  }, []);

  // Fetch selected employee's salary structure
  const fetchEmployeeSalary = async (empId) => {
    if (!empId) {
      setSalaryStructure(null);
      setStructureNotFound(false);
      return;
    }

    try {
      setLoadingStructure(true);
      setFormErrors({});
      const res = await getSalaryStructure(empId);
      if (res?.success && res.data) {
        setSalaryStructure(res.data);
        setStructureNotFound(false);
        setFormData({
          basic_salary: res.data.basic_salary !== undefined ? String(res.data.basic_salary) : '0',
          allowance_hra: res.data.allowance_hra !== undefined ? String(res.data.allowance_hra) : '0',
          allowance_other: res.data.allowance_other !== undefined ? String(res.data.allowance_other) : '0',
          deduction_tax: res.data.deduction_tax !== undefined ? String(res.data.deduction_tax) : '0',
          deduction_pf: res.data.deduction_pf !== undefined ? String(res.data.deduction_pf) : '0',
          deduction_other: res.data.deduction_other !== undefined ? String(res.data.deduction_other) : '0',
          effective_from: res.data.effective_from ? res.data.effective_from.split('T')[0] : ''
        });
      } else {
        setSalaryStructure(null);
        setStructureNotFound(true);
      }
    } catch (err) {
      if (err.status === 404) {
        // Employee exists but has no salary structure
        setSalaryStructure(null);
        setStructureNotFound(true);
      } else {
        showToast(err.message || 'Error fetching salary structure', 'error');
        setSalaryStructure(null);
        setStructureNotFound(true);
      }
    } finally {
      setLoadingStructure(false);
    }
  };

  useEffect(() => {
    if (selectedEmployeeId) {
      fetchEmployeeSalary(selectedEmployeeId);
    }
  }, [selectedEmployeeId]);

  // Selected Employee Details
  const currentEmployee = useMemo(() => {
    return employees.find((e) => String(e.id) === String(selectedEmployeeId)) || null;
  }, [employees, selectedEmployeeId]);

  // Handle Input Changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Form Validation
  const validate = () => {
    const errors = {};

    if (formData.basic_salary === '' || isNaN(Number(formData.basic_salary))) {
      errors.basic_salary = 'Basic salary is required and must be numeric.';
    } else if (Number(formData.basic_salary) < 0) {
      errors.basic_salary = 'Basic salary cannot be negative.';
    }

    if (formData.allowance_hra !== '' && Number(formData.allowance_hra) < 0) {
      errors.allowance_hra = 'HRA cannot be negative.';
    }

    if (formData.allowance_other !== '' && Number(formData.allowance_other) < 0) {
      errors.allowance_other = 'Other allowance cannot be negative.';
    }

    if (formData.deduction_tax !== '' && Number(formData.deduction_tax) < 0) {
      errors.deduction_tax = 'Tax deduction cannot be negative.';
    }

    if (formData.deduction_pf !== '' && Number(formData.deduction_pf) < 0) {
      errors.deduction_pf = 'PF deduction cannot be negative.';
    }

    if (formData.deduction_other !== '' && Number(formData.deduction_other) < 0) {
      errors.deduction_other = 'Other deduction cannot be negative.';
    }

    if (!formData.effective_from || !formData.effective_from.trim()) {
      errors.effective_from = 'Effective date is required.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Real-time Preview Calculation
  const previewCalculations = useMemo(() => {
    const basic = Math.max(0, Number(formData.basic_salary) || 0);
    const hra = Math.max(0, Number(formData.allowance_hra) || 0);
    const otherAllowance = Math.max(0, Number(formData.allowance_other) || 0);
    const totalAllowances = hra + otherAllowance;
    const grossEarnings = basic + totalAllowances;

    const tax = Math.max(0, Number(formData.deduction_tax) || 0);
    const pf = Math.max(0, Number(formData.deduction_pf) || 0);
    const otherDeduction = Math.max(0, Number(formData.deduction_other) || 0);
    const totalDeductions = tax + pf + otherDeduction;

    const estimatedNetSalary = grossEarnings - totalDeductions;

    return {
      basic,
      hra,
      otherAllowance,
      totalAllowances,
      grossEarnings,
      tax,
      pf,
      otherDeduction,
      totalDeductions,
      estimatedNetSalary
    };
  }, [formData]);

  // Handle Form Submit
  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      employee_id: Number(selectedEmployeeId),
      basic_salary: Number(formData.basic_salary) || 0,
      allowance_hra: Number(formData.allowance_hra) || 0,
      allowance_other: Number(formData.allowance_other) || 0,
      deduction_tax: Number(formData.deduction_tax) || 0,
      deduction_pf: Number(formData.deduction_pf) || 0,
      deduction_other: Number(formData.deduction_other) || 0,
      effective_from: formData.effective_from
    };

    try {
      setSaving(true);
      if (salaryStructure?.id) {
        // Update existing structure
        const res = await updateSalaryStructure(salaryStructure.id, payload);
        if (res?.success) {
          showToast('Salary structure updated successfully.');
          await fetchEmployeeSalary(selectedEmployeeId);
        }
      } else {
        // Create new structure
        const res = await createSalaryStructure(payload);
        if (res?.success) {
          showToast('Salary structure created successfully.');
          await fetchEmployeeSalary(selectedEmployeeId);
        }
      }
    } catch (err) {
      showToast(err.message || 'Failed to save salary structure.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Initialize new structure form for employee
  const handleInitializeNew = () => {
    const today = new Date().toISOString().split('T')[0];
    setFormData({
      basic_salary: '30000',
      allowance_hra: '0',
      allowance_other: '0',
      deduction_tax: '0',
      deduction_pf: '0',
      deduction_other: '0',
      effective_from: today
    });
    setStructureNotFound(false);
  };

  return (
    <div className="salary-structure-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Page Header */}
      <div className="page-header">
        <h2 className="page-title">Salary Structures</h2>
        <p className="page-subtitle">
          Manage employee compensation, allowances, and statutory deductions.
        </p>
      </div>

      {/* Employee Selector Card */}
      <div className="selector-card">
        <div className="selector-header">
          <div style={{ flex: 1, minWidth: '260px', maxWidth: '420px' }}>
            <label
              htmlFor="employee-select"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-main)',
                marginBottom: '6px'
              }}
            >
              Select Employee:
            </label>
            {loadingEmployees ? (
              <div className="skeleton-box" style={{ height: '42px' }}></div>
            ) : employeeError ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-danger)', fontSize: '13px' }}>
                <span>{employeeError}</span>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={loadEmployeesList}
                >
                  Retry
                </button>
              </div>
            ) : (
              <select
                id="employee-select"
                className="form-control"
                style={{ fontWeight: 600 }}
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} — {emp.designation || 'No Designation'} (#{emp.id})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Employee Summary Badge */}
          {currentEmployee && (
            <div className="employee-summary-badge">
              <div className="employee-avatar">
                {currentEmployee.name
                  ?.split(' ')
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase() || 'E'}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-main)' }}>
                  {currentEmployee.name}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {currentEmployee.designation || 'General Staff'} • {currentEmployee.department || 'Operations'}
                </div>
              </div>
              <div style={{ marginLeft: 'auto' }}>
                <span className={`status-pill ${currentEmployee.status === 'ACTIVE' ? 'active' : 'inactive'}`}>
                  {currentEmployee.status}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Form & Preview Area */}
      {!selectedEmployeeId ? (
        <div className="card state-panel">
          <div className="state-icon">👥</div>
          <div className="state-title">No Employee Selected</div>
          <div className="state-desc">
            Select an employee from the dropdown above to view or configure their salary structure.
          </div>
        </div>
      ) : loadingStructure ? (
        <div className="salary-grid">
          <div className="salary-form-card">
            <div className="skeleton-box" style={{ width: '40%', height: '24px', marginBottom: '20px' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '40px', marginBottom: '16px' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '40px', marginBottom: '16px' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '40px' }}></div>
          </div>
          <div className="preview-card">
            <div className="skeleton-box" style={{ width: '60%', height: '24px', marginBottom: '20px' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '120px' }}></div>
          </div>
        </div>
      ) : structureNotFound && !salaryStructure ? (
        <div className="card state-panel">
          <div className="state-icon">💼</div>
          <div className="state-title">No Salary Structure Configured</div>
          <div className="state-desc">
            {currentEmployee?.name} does not have a salary structure configured in the system yet.
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleInitializeNew}
          >
            + Create Salary Structure
          </button>
        </div>
      ) : (
        <div className="salary-grid">
          {/* Form Column */}
          <div className="salary-form-card">
            <form onSubmit={handleSave}>
              {/* Earnings Section */}
              <div className="form-section">
                <div className="form-section-title">
                  <span>Earnings</span>
                  <span className="form-section-badge badge-earnings">Allowances</span>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="basic-salary">
                    Basic Salary <span className="required">*</span>
                  </label>
                  <div className="input-prefix-wrapper">
                    <span className="input-prefix">₹</span>
                    <input
                      id="basic-salary"
                      name="basic_salary"
                      type="number"
                      min="0"
                      step="any"
                      className={`form-control-prefixed ${formErrors.basic_salary ? 'error' : ''}`}
                      placeholder="e.g. 35000"
                      value={formData.basic_salary}
                      onChange={handleInputChange}
                      disabled={saving}
                    />
                  </div>
                  {formErrors.basic_salary && <div className="error-text">{formErrors.basic_salary}</div>}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="allowance-hra">
                      HRA (House Rent Allowance)
                    </label>
                    <div className="input-prefix-wrapper">
                      <span className="input-prefix">₹</span>
                      <input
                        id="allowance-hra"
                        name="allowance_hra"
                        type="number"
                        min="0"
                        step="any"
                        className={`form-control-prefixed ${formErrors.allowance_hra ? 'error' : ''}`}
                        placeholder="e.g. 12000"
                        value={formData.allowance_hra}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                    {formErrors.allowance_hra && <div className="error-text">{formErrors.allowance_hra}</div>}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="allowance-other">
                      Other Allowance
                    </label>
                    <div className="input-prefix-wrapper">
                      <span className="input-prefix">₹</span>
                      <input
                        id="allowance-other"
                        name="allowance_other"
                        type="number"
                        min="0"
                        step="any"
                        className={`form-control-prefixed ${formErrors.allowance_other ? 'error' : ''}`}
                        placeholder="e.g. 6000"
                        value={formData.allowance_other}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                    {formErrors.allowance_other && <div className="error-text">{formErrors.allowance_other}</div>}
                  </div>
                </div>
              </div>

              {/* Deductions Section */}
              <div className="form-section">
                <div className="form-section-title">
                  <span>Deductions</span>
                  <span className="form-section-badge badge-deductions">Statutory</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="deduction-tax">
                      Tax (TDS / Income Tax)
                    </label>
                    <div className="input-prefix-wrapper">
                      <span className="input-prefix">₹</span>
                      <input
                        id="deduction-tax"
                        name="deduction_tax"
                        type="number"
                        min="0"
                        step="any"
                        className={`form-control-prefixed ${formErrors.deduction_tax ? 'error' : ''}`}
                        placeholder="e.g. 3500"
                        value={formData.deduction_tax}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                    {formErrors.deduction_tax && <div className="error-text">{formErrors.deduction_tax}</div>}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="deduction-pf">
                      PF (Provident Fund)
                    </label>
                    <div className="input-prefix-wrapper">
                      <span className="input-prefix">₹</span>
                      <input
                        id="deduction-pf"
                        name="deduction_pf"
                        type="number"
                        min="0"
                        step="any"
                        className={`form-control-prefixed ${formErrors.deduction_pf ? 'error' : ''}`}
                        placeholder="e.g. 2500"
                        value={formData.deduction_pf}
                        onChange={handleInputChange}
                        disabled={saving}
                      />
                    </div>
                    {formErrors.deduction_pf && <div className="error-text">{formErrors.deduction_pf}</div>}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="deduction-other">
                    Other Deduction
                  </label>
                  <div className="input-prefix-wrapper">
                    <span className="input-prefix">₹</span>
                    <input
                      id="deduction-other"
                      name="deduction_other"
                      type="number"
                      min="0"
                      step="any"
                      className={`form-control-prefixed ${formErrors.deduction_other ? 'error' : ''}`}
                      placeholder="e.g. 600"
                      value={formData.deduction_other}
                      onChange={handleInputChange}
                      disabled={saving}
                    />
                  </div>
                  {formErrors.deduction_other && <div className="error-text">{formErrors.deduction_other}</div>}
                </div>
              </div>

              {/* Effective Date Section */}
              <div className="form-section">
                <div className="form-section-title">
                  <span>Schedule</span>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="effective-from">
                    Effective From <span className="required">*</span>
                  </label>
                  <input
                    id="effective-from"
                    name="effective_from"
                    type="date"
                    className={`form-control ${formErrors.effective_from ? 'error' : ''}`}
                    value={formData.effective_from}
                    onChange={handleInputChange}
                    disabled={saving}
                  />
                  {formErrors.effective_from && <div className="error-text">{formErrors.effective_from}</div>}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    'Saving...'
                  ) : salaryStructure?.id ? (
                    'Update Salary Structure'
                  ) : (
                    'Save Salary Structure'
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Real-time Payroll Preview */}
          <div className="preview-card">
            <div className="preview-header">
              <span className="preview-title">Payroll Preview</span>
              <span className="preview-pill">Live Estimate</span>
            </div>

            <div className="preview-list">
              <div className="preview-row">
                <span>Basic Salary</span>
                <span>{formatCurrency(previewCalculations.basic)}</span>
              </div>

              <div className="preview-row">
                <span>HRA</span>
                <span>{formatCurrency(previewCalculations.hra)}</span>
              </div>

              <div className="preview-row">
                <span>Other Allowance</span>
                <span>{formatCurrency(previewCalculations.otherAllowance)}</span>
              </div>

              <div className="preview-divider"></div>

              <div className="preview-row highlight earnings">
                <span>Total Allowances</span>
                <span>+{formatCurrency(previewCalculations.totalAllowances)}</span>
              </div>

              <div className="preview-row highlight">
                <span>Gross Earnings</span>
                <span>{formatCurrency(previewCalculations.grossEarnings)}</span>
              </div>

              <div className="preview-divider"></div>

              <div className="preview-row">
                <span>Tax (TDS)</span>
                <span>{formatCurrency(previewCalculations.tax)}</span>
              </div>

              <div className="preview-row">
                <span>Provident Fund (PF)</span>
                <span>{formatCurrency(previewCalculations.pf)}</span>
              </div>

              <div className="preview-row">
                <span>Other Deductions</span>
                <span>{formatCurrency(previewCalculations.otherDeduction)}</span>
              </div>

              <div className="preview-divider"></div>

              <div className="preview-row highlight deductions">
                <span>Total Deductions</span>
                <span>-{formatCurrency(previewCalculations.totalDeductions)}</span>
              </div>
            </div>

            {/* Big Net Salary Highlight Box */}
            <div className="preview-net-box">
              <div className="preview-net-label">Estimated Net Salary</div>
              <div className="preview-net-amount">
                {formatCurrency(previewCalculations.estimatedNetSalary)}
              </div>
            </div>

            <div className="preview-note">
              * Note: This preview is a real-time estimation based on current input values. Official monthly payslips are processed through the backend payroll engine.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
