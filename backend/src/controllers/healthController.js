const pool = require('../config/db');

/**
 * Health check controller
 * Checks both Express server status and MySQL database connectivity.
 */
const getHealthStatus = async (req, res, next) => {
  try {
    // Perform a lightweight query to test MySQL connectivity
    const [rows] = await pool.query('SELECT 1 + 1 AS db_check');

    if (rows && rows.length > 0) {
      return res.status(200).json({
        success: true,
        message: 'Payroll API and database are running',
        database: {
          status: 'connected',
          databaseName: process.env.DB_NAME || 'internship_payroll'
        },
        timestamp: new Date().toISOString()
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Database query executed but returned unexpected result'
      });
    }
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'Payroll API is running, but database connection failed',
      error: error.message
    });
  }
};

module.exports = {
  getHealthStatus
};
