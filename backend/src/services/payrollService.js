const pool = require('../config/db');

/**
 * Validates YYYY-MM month string
 * @param {string} monthYear 
 * @returns {boolean}
 */
const isValidMonthYear = (monthYear) => {
  if (!monthYear || typeof monthYear !== 'string') return false;
  const regex = /^(\d{4})-(0[1-9]|1[0-2])$/;
  return regex.test(monthYear.trim());
};

/**
 * Calculates the last calendar day of a given YYYY-MM month
 * @param {string} monthYear e.g. "2026-08"
 * @returns {string} e.g. "2026-08-31"
 */
const getMonthEndDate = (monthYear) => {
  const [yearStr, monthStr] = monthYear.trim().split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  // Day 0 of next month gives the last day of the current month
  const lastDay = new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
};

/**
 * Process monthly payroll inside a database transaction
 * @param {string} monthYear e.g. "2026-08"
 */
const processMonthlyPayroll = async (monthYear) => {
  const sanitizedMonthYear = monthYear.trim();
  const monthEndDate = getMonthEndDate(sanitizedMonthYear);

  const connection = await pool.getConnection();

  try {
    // 1. Begin MySQL Transaction
    await connection.beginTransaction();

    // 2. Find or create payroll_months record
    let payrollMonthId;
    const [existingMonthRows] = await connection.query(
      'SELECT id, month_year, is_closed FROM payroll_months WHERE month_year = ?',
      [sanitizedMonthYear]
    );

    if (existingMonthRows && existingMonthRows.length > 0) {
      payrollMonthId = existingMonthRows[0].id;
    } else {
      const [insertMonthResult] = await connection.query(
        'INSERT INTO payroll_months (month_year, is_closed) VALUES (?, 0)',
        [sanitizedMonthYear]
      );
      payrollMonthId = insertMonthResult.insertId;
    }

    // 3. Retrieve only ACTIVE employees
    const [activeEmployees] = await connection.query(
      'SELECT id, name, designation, department, status FROM employees WHERE status = ? ORDER BY id ASC',
      ['ACTIVE']
    );

    let employeesProcessed = 0;
    let totalBasicSalary = 0;
    let totalAllowances = 0;
    let totalDeductions = 0;
    let totalNetSalary = 0;

    const processedList = [];
    const skippedEmployees = [];

    // 4. Process each active employee
    for (const emp of activeEmployees) {
      // 4a. Check for duplicate payslip in this payroll month
      const [existingPayslip] = await connection.query(
        'SELECT id FROM payslips WHERE employee_id = ? AND payroll_month_id = ?',
        [emp.id, payrollMonthId]
      );

      if (existingPayslip && existingPayslip.length > 0) {
        skippedEmployees.push({
          employee_id: emp.id,
          employee_name: emp.name,
          reason: 'Payslip already generated for this month'
        });
        continue;
      }

      // 4b. Find the latest applicable salary structure where effective_from <= monthEndDate
      const salaryStructureQuery = `
        SELECT * FROM salary_structures 
        WHERE employee_id = ? AND effective_from <= ?
        ORDER BY effective_from DESC, id DESC
        LIMIT 1
      `;
      const [salaryRows] = await connection.query(salaryStructureQuery, [emp.id, monthEndDate]);

      if (!salaryRows || salaryRows.length === 0) {
        skippedEmployees.push({
          employee_id: emp.id,
          employee_name: emp.name,
          reason: 'No applicable salary structure found'
        });
        continue;
      }

      // 4c. Calculate salary breakdown
      const ss = salaryRows[0];
      const basic = Number(ss.basic_salary) || 0;
      const hra = Number(ss.allowance_hra) || 0;
      const otherAllowance = Number(ss.allowance_other) || 0;
      const tax = Number(ss.deduction_tax) || 0;
      const pf = Number(ss.deduction_pf) || 0;
      const otherDeduction = Number(ss.deduction_other) || 0;

      const allowances = hra + otherAllowance;
      const deductions = tax + pf + otherDeduction;
      const net = basic + allowances - deductions;

      // 4d. Create payslip record
      const insertPayslipQuery = `
        INSERT INTO payslips 
          (employee_id, payroll_month_id, basic_salary, total_allowances, total_deductions, net_salary)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const [payslipResult] = await connection.query(insertPayslipQuery, [
        emp.id,
        payrollMonthId,
        basic,
        allowances,
        deductions,
        net
      ]);

      // 4e. Accumulate summaries
      employeesProcessed += 1;
      totalBasicSalary += basic;
      totalAllowances += allowances;
      totalDeductions += deductions;
      totalNetSalary += net;

      processedList.push({
        payslip_id: payslipResult.insertId,
        employee_id: emp.id,
        employee_name: emp.name,
        basic_salary: basic,
        total_allowances: allowances,
        total_deductions: deductions,
        net_salary: net
      });
    }

    // 5. Commit Transaction
    await connection.commit();

    return {
      month_year: sanitizedMonthYear,
      payroll_month_id: payrollMonthId,
      employees_processed: employeesProcessed,
      employees_skipped: skippedEmployees.length,
      total_basic_salary: totalBasicSalary,
      total_allowances: totalAllowances,
      total_deductions: totalDeductions,
      total_net_salary: totalNetSalary,
      processed_details: processedList,
      skipped_employees: skippedEmployees
    };
  } catch (error) {
    // 6. Rollback transaction on critical error
    await connection.rollback();
    throw error;
  } finally {
    // 7. Always release connection
    connection.release();
  }
};

/**
 * Retrieve all payroll months ordered newest first
 */
const getAllPayrollMonths = async () => {
  const [rows] = await pool.query(
    'SELECT id, month_year, is_closed FROM payroll_months ORDER BY month_year DESC, id DESC'
  );
  return rows.map((row) => ({
    id: row.id,
    month_year: row.month_year,
    is_closed: Boolean(row.is_closed)
  }));
};

module.exports = {
  isValidMonthYear,
  processMonthlyPayroll,
  getAllPayrollMonths
};
