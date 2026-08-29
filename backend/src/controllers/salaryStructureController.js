const pool = require('../config/db');

/**
 * Helper to validate non-negative numeric components
 */
const isValidNonNegativeNumber = (val) => {
  if (val === undefined || val === null) return false;
  const num = Number(val);
  return typeof num === 'number' && !isNaN(num) && num >= 0;
};

/**
 * Helper to validate date string
 */
const isValidDate = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const timestamp = Date.parse(dateStr);
  return !isNaN(timestamp);
};

/**
 * Helper to format date as YYYY-MM-DD
 */
const formatDate = (dateVal) => {
  if (!dateVal) return null;
  if (typeof dateVal === 'string') {
    const match = dateVal.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return String(dateVal);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Helper to format salary structure object with numeric values
 */
const formatSalaryStructure = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    employee_id: row.employee_id,
    ...(row.employee_name !== undefined && { employee_name: row.employee_name }),
    ...(row.designation !== undefined && { designation: row.designation }),
    ...(row.department !== undefined && { department: row.department }),
    basic_salary: Number(row.basic_salary),
    allowance_hra: Number(row.allowance_hra || 0),
    allowance_other: Number(row.allowance_other || 0),
    deduction_tax: Number(row.deduction_tax || 0),
    deduction_pf: Number(row.deduction_pf || 0),
    deduction_other: Number(row.deduction_other || 0),
    effective_from: formatDate(row.effective_from)
  };
};

/**
 * @desc    Get employee salary structure by employeeId
 * @route   GET /api/salary-structures/:employeeId
 */
const getSalaryStructureByEmployeeId = async (req, res, next) => {
  try {
    const employeeId = Number(req.params.employeeId);

    // 1. Validate employeeId is a valid integer
    if (isNaN(employeeId) || employeeId <= 0 || !Number.isInteger(employeeId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employee ID format. Must be a positive integer.'
      });
    }

    // 2. Check that the employee exists
    const [employeeRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [employeeId]);
    if (!employeeRows || employeeRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Employee not found with id: ${employeeId}`
      });
    }

    // 3. Retrieve employee's latest/applicable salary structure using JOIN
    const query = `
      SELECT 
        ss.id,
        ss.employee_id,
        e.name AS employee_name,
        e.designation,
        e.department,
        ss.basic_salary,
        ss.allowance_hra,
        ss.allowance_other,
        ss.deduction_tax,
        ss.deduction_pf,
        ss.deduction_other,
        ss.effective_from
      FROM salary_structures ss
      JOIN employees e ON ss.employee_id = e.id
      WHERE ss.employee_id = ?
      ORDER BY ss.effective_from DESC, ss.id DESC
      LIMIT 1
    `;

    const [structureRows] = await pool.query(query, [employeeId]);

    // 4. Return HTTP 404 if employee exists but has no salary structure
    if (!structureRows || structureRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Salary structure not found for employee id: ${employeeId}`
      });
    }

    return res.status(200).json({
      success: true,
      data: formatSalaryStructure(structureRows[0])
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create salary structure
 * @route   POST /api/salary-structures
 */
const createSalaryStructure = async (req, res, next) => {
  try {
    const {
      employee_id,
      basic_salary,
      allowance_hra = 0,
      allowance_other = 0,
      deduction_tax = 0,
      deduction_pf = 0,
      deduction_other = 0,
      effective_from
    } = req.body;

    // Validate employee_id
    const empId = Number(employee_id);
    if (!employee_id || isNaN(empId) || empId <= 0 || !Number.isInteger(empId)) {
      return res.status(400).json({
        success: false,
        message: 'employee_id is required and must be a valid positive integer.'
      });
    }

    // Verify employee exists
    const [empRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [empId]);
    if (!empRows || empRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Employee not found with id: ${empId}. Cannot create salary structure.`
      });
    }

    // Validate basic_salary
    if (!isValidNonNegativeNumber(basic_salary)) {
      return res.status(400).json({
        success: false,
        message: 'basic_salary is required, must be numeric, and must be greater than or equal to 0.'
      });
    }

    // Validate optional allowances
    if (!isValidNonNegativeNumber(allowance_hra)) {
      return res.status(400).json({
        success: false,
        message: 'allowance_hra must be numeric and greater than or equal to 0.'
      });
    }

    if (!isValidNonNegativeNumber(allowance_other)) {
      return res.status(400).json({
        success: false,
        message: 'allowance_other must be numeric and greater than or equal to 0.'
      });
    }

    // Validate optional deductions
    if (!isValidNonNegativeNumber(deduction_tax)) {
      return res.status(400).json({
        success: false,
        message: 'deduction_tax must be numeric and greater than or equal to 0.'
      });
    }

    if (!isValidNonNegativeNumber(deduction_pf)) {
      return res.status(400).json({
        success: false,
        message: 'deduction_pf must be numeric and greater than or equal to 0.'
      });
    }

    if (!isValidNonNegativeNumber(deduction_other)) {
      return res.status(400).json({
        success: false,
        message: 'deduction_other must be numeric and greater than or equal to 0.'
      });
    }

    // Validate effective_from
    if (!isValidDate(effective_from)) {
      return res.status(400).json({
        success: false,
        message: 'effective_from is required and must be a valid date (e.g. YYYY-MM-DD).'
      });
    }

    const cleanDate = formatDate(effective_from);

    // Insert salary structure
    const insertQuery = `
      INSERT INTO salary_structures 
        (employee_id, basic_salary, allowance_hra, allowance_other, deduction_tax, deduction_pf, deduction_other, effective_from)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.query(insertQuery, [
      empId,
      Number(basic_salary),
      Number(allowance_hra),
      Number(allowance_other),
      Number(deduction_tax),
      Number(deduction_pf),
      Number(deduction_other),
      cleanDate
    ]);

    // Fetch created record with joined employee info
    const fetchQuery = `
      SELECT 
        ss.id,
        ss.employee_id,
        e.name AS employee_name,
        e.designation,
        e.department,
        ss.basic_salary,
        ss.allowance_hra,
        ss.allowance_other,
        ss.deduction_tax,
        ss.deduction_pf,
        ss.deduction_other,
        ss.effective_from
      FROM salary_structures ss
      JOIN employees e ON ss.employee_id = e.id
      WHERE ss.id = ?
    `;

    const [createdRows] = await pool.query(fetchQuery, [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Salary structure created successfully',
      data: formatSalaryStructure(createdRows[0])
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update salary structure by ID
 * @route   PUT /api/salary-structures/:id
 */
const updateSalaryStructure = async (req, res, next) => {
  try {
    const structureId = Number(req.params.id);

    if (isNaN(structureId) || structureId <= 0 || !Number.isInteger(structureId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid salary structure ID format. Must be a positive integer.'
      });
    }

    // Check if salary structure exists
    const [existingRows] = await pool.query('SELECT * FROM salary_structures WHERE id = ?', [structureId]);
    if (!existingRows || existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Salary structure not found with id: ${structureId}`
      });
    }

    const existing = existingRows[0];
    const {
      employee_id,
      basic_salary,
      allowance_hra,
      allowance_other,
      deduction_tax,
      deduction_pf,
      deduction_other,
      effective_from
    } = req.body;

    // Validate employee_id if provided
    let updatedEmployeeId = existing.employee_id;
    if (employee_id !== undefined) {
      const empId = Number(employee_id);
      if (isNaN(empId) || empId <= 0 || !Number.isInteger(empId)) {
        return res.status(400).json({
          success: false,
          message: 'employee_id must be a valid positive integer.'
        });
      }
      const [empRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [empId]);
      if (!empRows || empRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: `Employee not found with id: ${empId}`
        });
      }
      updatedEmployeeId = empId;
    }

    // Validate basic_salary if provided
    let updatedBasicSalary = existing.basic_salary;
    if (basic_salary !== undefined) {
      if (!isValidNonNegativeNumber(basic_salary)) {
        return res.status(400).json({
          success: false,
          message: 'basic_salary must be numeric and greater than or equal to 0.'
        });
      }
      updatedBasicSalary = Number(basic_salary);
    }

    // Validate allowances if provided
    let updatedHra = existing.allowance_hra;
    if (allowance_hra !== undefined) {
      if (!isValidNonNegativeNumber(allowance_hra)) {
        return res.status(400).json({
          success: false,
          message: 'allowance_hra must be numeric and greater than or equal to 0.'
        });
      }
      updatedHra = Number(allowance_hra);
    }

    let updatedOtherAllowance = existing.allowance_other;
    if (allowance_other !== undefined) {
      if (!isValidNonNegativeNumber(allowance_other)) {
        return res.status(400).json({
          success: false,
          message: 'allowance_other must be numeric and greater than or equal to 0.'
        });
      }
      updatedOtherAllowance = Number(allowance_other);
    }

    // Validate deductions if provided
    let updatedTax = existing.deduction_tax;
    if (deduction_tax !== undefined) {
      if (!isValidNonNegativeNumber(deduction_tax)) {
        return res.status(400).json({
          success: false,
          message: 'deduction_tax must be numeric and greater than or equal to 0.'
        });
      }
      updatedTax = Number(deduction_tax);
    }

    let updatedPf = existing.deduction_pf;
    if (deduction_pf !== undefined) {
      if (!isValidNonNegativeNumber(deduction_pf)) {
        return res.status(400).json({
          success: false,
          message: 'deduction_pf must be numeric and greater than or equal to 0.'
        });
      }
      updatedPf = Number(deduction_pf);
    }

    let updatedOtherDeduction = existing.deduction_other;
    if (deduction_other !== undefined) {
      if (!isValidNonNegativeNumber(deduction_other)) {
        return res.status(400).json({
          success: false,
          message: 'deduction_other must be numeric and greater than or equal to 0.'
        });
      }
      updatedOtherDeduction = Number(deduction_other);
    }

    // Validate effective_from if provided
    let updatedEffectiveFrom = formatDate(existing.effective_from);
    if (effective_from !== undefined) {
      if (!isValidDate(effective_from)) {
        return res.status(400).json({
          success: false,
          message: 'effective_from must be a valid date (e.g. YYYY-MM-DD).'
        });
      }
      updatedEffectiveFrom = formatDate(effective_from);
    }

    const updateQuery = `
      UPDATE salary_structures SET
        employee_id = ?,
        basic_salary = ?,
        allowance_hra = ?,
        allowance_other = ?,
        deduction_tax = ?,
        deduction_pf = ?,
        deduction_other = ?,
        effective_from = ?
      WHERE id = ?
    `;

    await pool.query(updateQuery, [
      updatedEmployeeId,
      updatedBasicSalary,
      updatedHra,
      updatedOtherAllowance,
      updatedTax,
      updatedPf,
      updatedOtherDeduction,
      updatedEffectiveFrom,
      structureId
    ]);

    // Fetch updated record with joined employee info
    const fetchQuery = `
      SELECT 
        ss.id,
        ss.employee_id,
        e.name AS employee_name,
        e.designation,
        e.department,
        ss.basic_salary,
        ss.allowance_hra,
        ss.allowance_other,
        ss.deduction_tax,
        ss.deduction_pf,
        ss.deduction_other,
        ss.effective_from
      FROM salary_structures ss
      JOIN employees e ON ss.employee_id = e.id
      WHERE ss.id = ?
    `;

    const [updatedRows] = await pool.query(fetchQuery, [structureId]);

    return res.status(200).json({
      success: true,
      message: 'Salary structure updated successfully',
      data: formatSalaryStructure(updatedRows[0])
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSalaryStructureByEmployeeId,
  createSalaryStructure,
  updateSalaryStructure
};
