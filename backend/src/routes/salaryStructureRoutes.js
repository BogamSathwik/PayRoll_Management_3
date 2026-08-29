const express = require('express');
const router = express.Router();
const {
  getSalaryStructureByEmployeeId,
  createSalaryStructure,
  updateSalaryStructure
} = require('../controllers/salaryStructureController');

// /api/salary-structures routes
router.get('/:employeeId', getSalaryStructureByEmployeeId);
router.post('/', createSalaryStructure);
router.put('/:id', updateSalaryStructure);

module.exports = router;
