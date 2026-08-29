import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000
});

// Response interceptor for consistent error extraction
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const customError = {
      status: error.response?.status || 500,
      message: error.response?.data?.message || error.message || 'An unexpected error occurred',
      data: error.response?.data || null
    };
    return Promise.reject(customError);
  }
);

// API Service Functions
export const checkHealth = async () => {
  const res = await api.get('/health');
  return res.data;
};

export const getEmployees = async () => {
  const res = await api.get('/employees');
  return res.data;
};

export const getEmployeeById = async (id) => {
  const res = await api.get(`/employees/${id}`);
  return res.data;
};

export const createEmployee = async (employeeData) => {
  const res = await api.post('/employees', employeeData);
  return res.data;
};

export const updateEmployee = async (id, employeeData) => {
  const res = await api.put(`/employees/${id}`, employeeData);
  return res.data;
};

export const deleteEmployee = async (id) => {
  const res = await api.delete(`/employees/${id}`);
  return res.data;
};

export const getSalaryStructure = async (employeeId) => {
  const res = await api.get(`/salary-structures/${employeeId}`);
  return res.data;
};

export const createSalaryStructure = async (salaryData) => {
  const res = await api.post('/salary-structures', salaryData);
  return res.data;
};

export const updateSalaryStructure = async (id, salaryData) => {
  const res = await api.put(`/salary-structures/${id}`, salaryData);
  return res.data;
};

export const runPayroll = async (monthYear) => {
  const res = await api.post(`/payroll/run?month_year=${monthYear}`);
  return res.data;
};

export const getPayrollMonths = async () => {
  const res = await api.get('/payroll/months');
  return res.data;
};

export const getPayslips = async (params = {}) => {
  const res = await api.get('/payslips', { params });
  return res.data;
};

export const getPayslipById = async (id) => {
  const res = await api.get(`/payslips/${id}`);
  return res.data;
};

export default api;
