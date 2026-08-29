const express = require('express');
const router = express.Router();
const { runPayroll, getPayrollMonths } = require('../controllers/payrollController');

// POST /api/payroll/run?month_year=YYYY-MM
router.post('/run', runPayroll);

// GET /api/payroll/months
router.get('/months', getPayrollMonths);

module.exports = router;
