const pool = require('../config/db');

/**
 * Valid employee status values
 */
const VALID_STATUSES = ['ACTIVE', 'INACTIVE'];

/**
 * @desc    Get all employees ordered by newest first
 * @route   GET /api/employees
 */
const getAllEmployees = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM employees ORDER BY id DESC');
    return res.status(200).json({
      success: true,
      data: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single employee by ID
 * @route   GET /api/employees/:id
 */
const getEmployeeById = async (req, res, next) => {
  try {
    const employeeId = Number(req.params.id);

    if (isNaN(employeeId) || employeeId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employee ID format'
      });
    }

    const [rows] = await pool.query('SELECT * FROM employees WHERE id = ?', [employeeId]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Employee not found with id: ${employeeId}`
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new employee
 * @route   POST /api/employees
 */
const createEmployee = async (req, res, next) => {
  try {
    const { name, designation, department, join_date, status } = req.body;

    // Validation: name is required and cannot be empty
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Name is required and cannot be empty'
      });
    }

    // Validation: status is optional, defaults to ACTIVE, must be ACTIVE or INACTIVE
    let employeeStatus = 'ACTIVE';
    if (status !== undefined && status !== null) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status: "${status}". Status must be either ACTIVE or INACTIVE`
        });
      }
      employeeStatus = status;
    }

    const sanitizedName = name.trim();
    const sanitizedDesignation = designation !== undefined && designation !== null ? designation.toString().trim() : null;
    const sanitizedDepartment = department !== undefined && department !== null ? department.toString().trim() : null;
    const sanitizedJoinDate = join_date || null;

    const [result] = await pool.query(
      'INSERT INTO employees (name, designation, department, join_date, status) VALUES (?, ?, ?, ?, ?)',
      [sanitizedName, sanitizedDesignation, sanitizedDepartment, sanitizedJoinDate, employeeStatus]
    );

    const [newEmployeeRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: newEmployeeRows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update employee by ID
 * @route   PUT /api/employees/:id
 */
const updateEmployee = async (req, res, next) => {
  try {
    const employeeId = Number(req.params.id);

    if (isNaN(employeeId) || employeeId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employee ID format'
      });
    }

    // Check if employee exists
    const [existingRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [employeeId]);
    if (!existingRows || existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Employee not found with id: ${employeeId}`
      });
    }

    const existing = existingRows[0];
    const { name, designation, department, join_date, status } = req.body;

    // Validate name if provided
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Name cannot be empty'
        });
      }
    }

    // Validate status if provided
    if (status !== undefined && status !== null) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status: "${status}". Status must be either ACTIVE or INACTIVE`
        });
      }
    }

    const updatedName = name !== undefined ? name.trim() : existing.name;
    const updatedDesignation = designation !== undefined ? (designation ? designation.toString().trim() : null) : existing.designation;
    const updatedDepartment = department !== undefined ? (department ? department.toString().trim() : null) : existing.department;
    const updatedJoinDate = join_date !== undefined ? (join_date || null) : existing.join_date;
    const updatedStatus = status !== undefined ? status : existing.status;

    await pool.query(
      'UPDATE employees SET name = ?, designation = ?, department = ?, join_date = ?, status = ? WHERE id = ?',
      [updatedName, updatedDesignation, updatedDepartment, updatedJoinDate, updatedStatus, employeeId]
    );

    const [updatedRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [employeeId]);

    return res.status(200).json({
      success: true,
      message: 'Employee updated successfully',
      data: updatedRows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete employee by ID
 * @route   DELETE /api/employees/:id
 */
const deleteEmployee = async (req, res, next) => {
  try {
    const employeeId = Number(req.params.id);

    if (isNaN(employeeId) || employeeId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employee ID format'
      });
    }

    // Check if employee exists
    const [existingRows] = await pool.query('SELECT * FROM employees WHERE id = ?', [employeeId]);
    if (!existingRows || existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Employee not found with id: ${employeeId}`
      });
    }

    await pool.query('DELETE FROM employees WHERE id = ?', [employeeId]);

    return res.status(200).json({
      success: true,
      message: 'Employee deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee
};
