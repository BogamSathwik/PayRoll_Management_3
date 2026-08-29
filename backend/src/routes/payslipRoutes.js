const express = require('express');
const router = express.Router();
const { getAllPayslips, getPayslipById } = require('../controllers/payslipController');

// /api/payslips routes
router.get('/', getAllPayslips);
router.get('/:id', getPayslipById);

module.exports = router;
