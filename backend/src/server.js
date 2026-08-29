const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const pool = require('./config/db');
const healthRoutes = require('./routes/healthRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const salaryStructureRoutes = require('./routes/salaryStructureRoutes');
const payrollRoutes = require('./routes/payrollRoutes');
const payslipRoutes = require('./routes/payslipRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api', healthRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/salary-structures', salaryStructureRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/payslips', payslipRoutes);

// Root route for quick verification
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Payroll Management System API',
    healthCheck: '/api/health'
  });
});

// 404 and Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server and verify database connection
const startServer = async () => {
  try {
    // Verify database connection pool
    const connection = await pool.getConnection();
    console.log(`[Database] Connected successfully to MySQL database "${process.env.DB_NAME || 'internship_payroll'}"`);
    connection.release();

    app.listen(PORT, () => {
      console.log(`[Server] Payroll backend server is running on http://localhost:${PORT}`);
      console.log(`[Server] Health check available at http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('[Database Error] Failed to connect to MySQL database:', error.message);
    console.warn('[Server] Starting server in degraded mode (database unreachable)...');
    
    app.listen(PORT, () => {
      console.log(`[Server] Payroll backend server running on http://localhost:${PORT} (Database disconnected)`);
    });
  }
};

startServer();

module.exports = app;
