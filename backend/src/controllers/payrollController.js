const {
  isValidMonthYear,
  processMonthlyPayroll,
  getAllPayrollMonths
} = require('../services/payrollService');

/**
 * @desc    Run monthly payroll for a given month_year (YYYY-MM)
 * @route   POST /api/payroll/run?month_year=YYYY-MM
 */
const runPayroll = async (req, res, next) => {
  try {
    const monthYear = req.query.month_year || req.body.month_year;

    // Validate existence
    if (!monthYear || typeof monthYear !== 'string' || monthYear.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'month_year query parameter is required in YYYY-MM format (e.g., ?month_year=2026-08)'
      });
    }

    // Validate format and calendar month
    if (!isValidMonthYear(monthYear)) {
      return res.status(400).json({
        success: false,
        message: `Invalid month_year value: "${monthYear}". Must follow YYYY-MM format with valid month (01-12).`
      });
    }

    const payrollSummary = await processMonthlyPayroll(monthYear);

    return res.status(200).json({
      success: true,
      message: 'Payroll processed successfully',
      data: {
        month_year: payrollSummary.month_year,
        employees_processed: payrollSummary.employees_processed,
        employees_skipped: payrollSummary.employees_skipped,
        total_basic_salary: payrollSummary.total_basic_salary,
        total_allowances: payrollSummary.total_allowances,
        total_deductions: payrollSummary.total_deductions,
        total_net_salary: payrollSummary.total_net_salary,
        skipped_employees: payrollSummary.skipped_employees
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all payroll months
 * @route   GET /api/payroll/months
 */
const getPayrollMonths = async (req, res, next) => {
  try {
    const months = await getAllPayrollMonths();
    return res.status(200).json({
      success: true,
      data: months
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  runPayroll,
  getPayrollMonths
};
