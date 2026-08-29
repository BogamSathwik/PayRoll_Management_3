const pool = require('../config/db');

/**
 * Validates YYYY-MM month string
 */
const isValidMonthYear = (monthYear) => {
  if (!monthYear || typeof monthYear !== 'string') return false;
  const regex = /^(\d{4})-(0[1-9]|1[0-2])$/;
  return regex.test(monthYear.trim());
};

/**
 * Helper to format payslip output
 */
const formatPayslipItem = (row, includeDetail = false) => {
  if (!row) return null;
  const item = {
    id: row.id,
    employee_id: row.employee_id,
    employee_name: row.employee_name,
    designation: row.designation,
    department: row.department,
    month_year: row.month_year,
    ...(includeDetail && {
      is_closed: Boolean(row.is_closed),
      payroll_month_id: row.payroll_month_id
    }),
    basic_salary: Number(row.basic_salary),
    total_allowances: Number(row.total_allowances),
    total_deductions: Number(row.total_deductions),
    net_salary: Number(row.net_salary),
    generated_at: row.generated_at ? String(row.generated_at) : null
  };
  return item;
};

/**
 * @desc    Get payslips with optional filtering (employee_id, month_year)
 * @route   GET /api/payslips
 */
const getAllPayslips = async (req, res, next) => {
  try {
    const { employee_id, month_year } = req.query;

    const conditions = [];
    const params = [];

    // Validate employee_id if provided
    if (employee_id !== undefined && employee_id !== '') {
      const empId = Number(employee_id);
      if (isNaN(empId) || empId <= 0 || !Number.isInteger(empId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid employee_id filter. Must be a positive integer.'
        });
      }
      conditions.push('p.employee_id = ?');
      params.push(empId);
    }

    // Validate month_year if provided
    if (month_year !== undefined && month_year !== '') {
      if (!isValidMonthYear(month_year)) {
        return res.status(400).json({
          success: false,
          message: `Invalid month_year filter: "${month_year}". Must follow YYYY-MM format with valid month (01-12).`
        });
      }
      conditions.push('pm.month_year = ?');
      params.push(month_year.trim());
    }

    let query = `
      SELECT 
        p.id,
        p.employee_id,
        e.name AS employee_name,
        e.designation,
        e.department,
        pm.month_year,
        p.basic_salary,
        p.total_allowances,
        p.total_deductions,
        p.net_salary,
        p.generated_at
      FROM payslips p
      JOIN employees e ON p.employee_id = e.id
      JOIN payroll_months pm ON p.payroll_month_id = pm.id
    `;

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ' ORDER BY p.id DESC';

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      data: rows.map(r => formatPayslipItem(r, false))
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single payslip by ID
 * @route   GET /api/payslips/:id
 */
const getPayslipById = async (req, res, next) => {
  try {
    const payslipId = Number(req.params.id);

    if (isNaN(payslipId) || payslipId <= 0 || !Number.isInteger(payslipId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payslip ID format. Must be a positive integer.'
      });
    }

    const query = `
      SELECT 
        p.id,
        p.employee_id,
        e.name AS employee_name,
        e.designation,
        e.department,
        pm.month_year,
        pm.is_closed,
        p.payroll_month_id,
        p.basic_salary,
        p.total_allowances,
        p.total_deductions,
        p.net_salary,
        p.generated_at
      FROM payslips p
      JOIN employees e ON p.employee_id = e.id
      JOIN payroll_months pm ON p.payroll_month_id = pm.id
      WHERE p.id = ?
    `;

    const [rows] = await pool.query(query, [payslipId]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Payslip not found with id: ${payslipId}`
      });
    }

    return res.status(200).json({
      success: true,
      data: formatPayslipItem(rows[0], true)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllPayslips,
  getPayslipById
};
