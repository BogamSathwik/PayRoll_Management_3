# PayFlow HR — Payroll Management System
> **Assessment 3: Full-Stack Payroll Management Application**

[![Node.js](https://img.shields.io/badge/Node.js-v18+-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-blue.svg)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-18-cyan.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-purple.svg)](https://vitejs.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.x-orange.svg)](https://www.mysql.com/)

PayFlow HR is a full-stack Payroll Management System designed to handle workforce management, salary structure configuration, automated monthly payroll processing, duplicate prevention, and payslip generation with browser print/PDF support.

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Key Features](#2-key-features)
- [3. Technology Stack](#3-technology-stack)
- [4. System Architecture](#4-system-architecture)
- [5. Project Structure](#5-project-structure)
- [6. Database Schema & Tables](#6-database-schema--tables)
- [7. Backend API Endpoints](#7-backend-api-endpoints)
- [8. Payroll Calculation Logic](#8-payroll-calculation-logic)
- [9. Frontend Pages & Modules](#9-frontend-pages--modules)
- [10. Setup and Installation](#10-setup-and-installation)
- [11. Environment Variables](#11-environment-variables)
- [12. Running the Application](#12-running-the-application)
- [13. Testing and Acceptance Results](#13-testing-and-acceptance-results)
- [14. Verified Baseline Data](#14-verified-baseline-data)
- [15. Print & Export Functionality](#15-print--export-functionality)
- [16. Future Improvements](#16-future-improvements)
- [17. Author & Acknowledgments](#17-author--acknowledgments)

---

## 1. Project Overview

The **Payroll Management System (PayFlow HR)** provides human resources and finance teams with an end-to-end platform for administering employee compensation. The system eliminates manual payroll computation errors by executing transaction-safe monthly payroll runs, enforcing business rules (e.g., active employee eligibility, effective salary schedules, and duplicate cycle prevention), and generating audit-ready payslips.

---

## 2. Key Features

- **Workforce Profile Administration**: Complete CRUD operations for employee records, status toggling (`ACTIVE` / `INACTIVE`), real-time case-insensitive search, and instant status filtering.
- **Dynamic Salary Breakdown Configuration**: Custom earnings components (Basic Salary, HRA, Other Allowances) and statutory deduction components (Income Tax/TDS, PF, Other Deductions) linked to effective dates.
- **Real-Time Client-Side Payroll Preview**: Live estimated calculation of Total Allowances, Gross Earnings, Total Deductions, and Estimated Net Salary before saving configurations.
- **Automated Transactional Payroll Engine**: ACID-compliant monthly payroll calculation (`POST /api/payroll/run?month_year=YYYY-MM`) supporting active workforce batch processing.
- **Duplicate Payroll Prevention**: Automatic skip-logic and detection that prevents duplicate payslip generation for employees who have already been processed in a given cycle.
- **Multi-Criteria Payslip Archive**: Server-filtered payslip querying by employee ID, payroll month (`YYYY-MM`), or combined parameters.
- **Executive Printable Payslip Document**: Dedicated `/payslips/:id` document view styled for A4 paper and PDF export via `@media print` stylesheets.
- **Live System Health Monitoring**: Real-time heartbeat indicator in the header verifying backend connectivity and MySQL database availability.
- **Responsive Layout**: Fluid design system accommodating Desktop (1440px), Laptop (1280px), Tablet (768px), and Mobile (390px) viewports with collapsible drawer navigation.

---

## 3. Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database Client**: `mysql2/promise` (connection pooling with `dateStrings: true` for timezone-safe date handling)
- **Middleware**: CORS, Dotenv, Centralized Error Handling

### Frontend
- **Library**: React 18 (Hooks, Context, Functional Components)
- **Build Tool / Bundler**: Vite
- **Routing**: React Router DOM (v6)
- **HTTP Client**: Axios (configured with interceptors and base URLs)
- **Styling**: Vanilla CSS3 (Custom Design System with CSS Variables, Flexbox, CSS Grid, and Print Media queries)
- **Typography**: Google Fonts (*Plus Jakarta Sans* & *Inter*)

### Database
- **Engine**: MySQL 8.x
- **Database Name**: `internship_payroll`

---

## 4. System Architecture

```text
┌──────────────────────────────────────────────────────────┐
│                   React + Vite Frontend                  │
│  (Dashboard, Employees, Salary Structures, Payroll, Slip)│
└────────────────────────────┬─────────────────────────────┘
                             │  Axios HTTP Requests (JSON)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                   Express.js Backend                     │
│  (Controllers, Services, Routers, Error Middleware)      │
└────────────────────────────┬─────────────────────────────┘
                             │  mysql2/promise Connection Pool
                             ▼
┌──────────────────────────────────────────────────────────┐
│                      MySQL Database                      │
│   (employees, salary_structures, payroll_months, payslips)│
└──────────────────────────────────────────────────────────┘
```

---

## 5. Project Structure

```text
payroll-management/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                 # MySQL connection pool configuration
│   │   ├── controllers/
│   │   │   ├── employeeController.js # Employee CRUD and validation logic
│   │   │   ├── salaryStructureController.js # Salary structure CRUD & joins
│   │   │   ├── payrollController.js  # Monthly payroll run handler & history
│   │   │   └── payslipController.js  # Payslip list, filters & detail queries
│   │   ├── middleware/
│   │   │   ├── errorHandler.js       # Centralized error handler
│   │   │   └── notFoundHandler.js    # 404 handler for unknown routes
│   │   ├── routes/
│   │   │   ├── employeeRoutes.js
│   │   │   ├── salaryStructureRoutes.js
│   │   │   ├── payrollRoutes.js
│   │   │   └── payslipRoutes.js
│   │   ├── services/
│   │   │   └── payrollService.js     # Transactional batch calculation logic
│   │   └── server.js                 # Express application entrypoint
│   ├── .env                          # Backend environment configuration
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx            # Top bar with live backend health & mobile toggle
│   │   │   ├── Sidebar.jsx           # Responsive sidebar with active route glow
│   │   │   ├── Toast.jsx             # Notification toasts for success/error alerts
│   │   │   ├── EmployeeModal.jsx     # Add/Edit employee modal dialog
│   │   │   └── ConfirmDialog.jsx     # Reusable confirmation dialog
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx         # Live metrics overview & quick actions
│   │   │   ├── Employees.jsx         # Workforce directory, search & filters
│   │   │   ├── SalaryStructures.jsx  # Salary setup & live Payroll Preview
│   │   │   ├── Payroll.jsx           # Payroll execution engine & history table
│   │   │   ├── Payslips.jsx          # Server-filtered payslip archive
│   │   │   ├── PayslipDetail.jsx     # Printable HR payslip document view
│   │   │   └── NotFound.jsx          # 404 Fallback page
│   │   ├── layouts/
│   │   │   └── MainLayout.jsx        # App layout shell with Sidebar and Header
│   │   ├── services/
│   │   │   └── api.js                # Centralized Axios instance & API methods
│   │   ├── utils/
│   │   │   └── formatters.js         # Currency (INR) and Date formatting utilities
│   │   ├── App.jsx                   # React Router route definitions
│   │   ├── App.css
│   │   ├── index.css                 # Design system tokens, styles & print queries
│   │   └── main.jsx                  # React DOM root entrypoint
│   ├── .env                          # Frontend environment configuration
│   ├── index.html                    # HTML document shell with typography links
│   ├── package.json
│   └── vite.config.js                # Vite build and dev server configuration
│
└── README.md
```

---

## 6. Database Schema & Tables

The system operates on the `internship_payroll` MySQL database containing four relational tables:

### 1. `employees`
Stores workforce demographic and employment status records.
- `id` (INT, Primary Key, Auto Increment)
- `name` (VARCHAR(255), Not Null)
- `designation` (VARCHAR(100))
- `department` (VARCHAR(100))
- `join_date` (DATE)
- `status` (ENUM('ACTIVE', 'INACTIVE'), Default: 'ACTIVE')
- `created_at` (TIMESTAMP, Default: CURRENT_TIMESTAMP)

### 2. `salary_structures`
Stores employee compensation packages and effective dates.
- `id` (INT, Primary Key, Auto Increment)
- `employee_id` (INT, Foreign Key $\rightarrow$ `employees.id`)
- `basic_salary` (DECIMAL(10,2), Not Null)
- `allowance_hra` (DECIMAL(10,2), Default: 0.00)
- `allowance_other` (DECIMAL(10,2), Default: 0.00)
- `deduction_tax` (DECIMAL(10,2), Default: 0.00)
- `deduction_pf` (DECIMAL(10,2), Default: 0.00)
- `deduction_other` (DECIMAL(10,2), Default: 0.00)
- `effective_from` (DATE, Not Null)

### 3. `payroll_months`
Tracks processed monthly payroll cycles.
- `id` (INT, Primary Key, Auto Increment)
- `month_year` (VARCHAR(7), Unique, Not Null) — Format: `YYYY-MM`
- `is_closed` (BOOLEAN, Default: FALSE)
- `created_at` (TIMESTAMP, Default: CURRENT_TIMESTAMP)

### 4. `payslips`
Stores generated payslips and official financial snapshots.
- `id` (INT, Primary Key, Auto Increment)
- `employee_id` (INT, Foreign Key $\rightarrow$ `employees.id`)
- `payroll_month_id` (INT, Foreign Key $\rightarrow$ `payroll_months.id`)
- `basic_salary` (DECIMAL(10,2), Not Null)
- `total_allowances` (DECIMAL(10,2), Not Null)
- `total_deductions` (DECIMAL(10,2), Not Null)
- `net_salary` (DECIMAL(10,2), Not Null)
- `generated_at` (TIMESTAMP, Default: CURRENT_TIMESTAMP)

---

## 7. Backend API Endpoints

All endpoints are prefixed with `/api`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend and MySQL connectivity health check |
| `GET` | `/api/employees` | List all employees |
| `GET` | `/api/employees/:id` | Get single employee details |
| `POST` | `/api/employees` | Create a new employee record |
| `PUT` | `/api/employees/:id` | Update an existing employee profile |
| `DELETE` | `/api/employees/:id` | Delete an employee record |
| `GET` | `/api/salary-structures/:employeeId` | Get active salary structure for an employee |
| `POST` | `/api/salary-structures` | Create a salary structure for an employee |
| `PUT` | `/api/salary-structures/:id` | Update an existing salary structure |
| `POST` | `/api/payroll/run?month_year=YYYY-MM` | Execute monthly payroll calculations |
| `GET` | `/api/payroll/months` | Retrieve historical processed payroll cycles |
| `GET` | `/api/payslips` | List payslips (supports `?employee_id=` and `?month_year=`) |
| `GET` | `/api/payslips/:id` | Get detailed payslip record by ID |

---

## 8. Payroll Calculation Logic

The backend payroll service calculates monthly compensation for active employees based on the following formulas:

$$\text{Total Allowances} = \text{HRA} + \text{Other Allowance}$$
$$\text{Gross Earnings} = \text{Basic Salary} + \text{Total Allowances}$$
$$\text{Total Deductions} = \text{Tax (TDS)} + \text{Provident Fund (PF)} + \text{Other Deduction}$$
$$\text{Net Salary} = \text{Gross Earnings} - \text{Total Deductions}$$

### Execution Rules
1. Only employees with `status = 'ACTIVE'` and a valid `join_date <= payroll_month_end` are processed.
2. The system queries the most recent `salary_structures` record where `effective_from <= payroll_month_end`.
3. If an employee already has an existing payslip in `payslips` for the target `payroll_month_id`, the system skips calculation to ensure duplicate prevention.

---

## 9. Frontend Pages & Modules

| Route | Page | Functionality |
|---|---|---|
| `/dashboard` | `Dashboard.jsx` | Live employee counts, current cycle totals, recent payroll table, financial breakdown card, and quick navigation. |
| `/employees` | `Employees.jsx` | Directory table, real-time client-side search, status filter tabs, creation/edit modals, and custom deletion dialogs. |
| `/salary-structures` | `SalaryStructures.jsx` | Employee picker, compensation breakdown form with non-negative validation, and dynamic real-time Payroll Preview. |
| `/payroll` | `Payroll.jsx` | Month period selector, confirmation dialog, execution trigger, summary metrics, skipped notice, and history table. |
| `/payslips` | `Payslips.jsx` | Server-filtered payslip archive (by employee/month) with formatted INR currency values and view actions. |
| `/payslips/:id` | `PayslipDetail.jsx` | Formal PayFlow HR document layout with earnings/deductions breakdown, Net Disbursed banner, and Print action. |
| `*` | `NotFound.jsx` | 404 Fallback page with return to dashboard link. |

---

## 10. Setup and Installation

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)
- MySQL Server (v8.0 or higher)

### Repository Cloning
```bash
git clone <repository-url>
cd payroll-management
```

---

## 11. Environment Variables

### Backend (`backend/.env`)
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=internship_payroll
```

### Frontend (`frontend/.env`)
Create a `.env` file in the `frontend/` directory:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 12. Running the Application

### 1. Start the Backend Server
```bash
cd backend
npm install
node src/server.js
```
*Backend runs on `http://localhost:5000`.*

### 2. Start the Frontend Application
In a separate terminal window:
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

---

## 13. Testing and Acceptance Results

A comprehensive 12-point end-to-end acceptance test was performed across the stack:

| Test # | Test Scope | Verification Focus | Result |
|---|---|---|---|
| **1** | Application Startup | Backend port 5000, Frontend port 5173, `GET /api/health` 200 OK | **PASS** |
| **2** | Dashboard Integration | Dynamic API metrics (Total: 2, Active: 2, Cycle: August 2026, Net: ₹46,400) | **PASS** |
| **3** | Employee Lifecycle | Search, status filter, creation, edit, deletion confirmation dialog | **PASS** |
| **4** | Salary Structure | Rahul Kumar baseline inputs & live calculation preview | **PASS** |
| **5** | Payroll Engine | Month selector, confirmation modal cancel flow, duplicate skip logic | **PASS** |
| **6** | Payslip Archive | Employee filter, Month filter, Combined filter, Clear action | **PASS** |
| **7** | Payslip Document | Detailed document rendering at `/payslips/:id` with Net Salary emphasis | **PASS** |
| **8** | Print Functionality | `@media print` rules hide sidebars/headers for clean A4 printing | **PASS** |
| **9** | Navigation Routing | Seamless routing across all 5 modules with 0 broken links | **PASS** |
| **10** | Responsive Design | Verified at 1440px (Desktop), 1280px (Laptop), 768px (Tablet), 390px (Mobile) | **PASS** |
| **11** | Console Integrity | Developer tools inspection verified 0 errors and 0 warnings | **PASS** |
| **12** | Database Integrity | SQL group query confirmed exactly 1 payslip record for August 2026 | **PASS** |

### **Status: FINAL ACCEPTANCE TEST: PASS**

---

## 14. Verified Baseline Data

The following baseline records are validated and active in the database:

### Employee Profile (Rahul Kumar)
- **ID**: `1`
- **Name**: `Rahul Kumar`
- **Designation**: `Senior Software Engineer`
- **Department**: `Platform Engineering`
- **Join Date**: `2026-08-01`
- **Status**: `ACTIVE`

### Salary Structure
- **Basic Salary**: `₹35,000.00`
- **HRA**: `₹12,000.00`
- **Other Allowance**: `₹6,000.00`
- **Tax (TDS)**: `₹3,500.00`
- **Provident Fund (PF)**: `₹2,500.00`
- **Other Deduction**: `₹600.00`
- **Effective From**: `2026-08-01`

### August 2026 Payroll Summary
- **Gross Earnings**: `₹53,000.00`
- **Total Deductions**: `₹6,600.00`
- **Net Disbursed Salary**: **`₹46,400.00`**

---

## 15. Print & Export Functionality

When viewing any payslip at `/payslips/:id`, clicking the **"Print Payslip"** button initiates browser printing (`window.print()`).

The integrated `@media print` stylesheet automatically:
- Hides sidebar navigation, application headers, action buttons, filter bars, and notification toasts.
- Sets the page background to clean white and expands the document container to 100% width.
- Formats the payslip with crisp borders and proportions tailored for **A4 paper** printing and **Save as PDF** export.

---

## 16. Future Improvements

- **Role-Based Access Control (RBAC)**: Authentication & authorization separating Admin, HR, and Employee self-service portals.
- **Automated Email Distribution**: Direct SMTP dispatch of generated monthly payslips to employee email inboxes.
- **Customizable Allowance Schemes**: Dynamic allowance/deduction category builders without fixed database columns.
- **Attendance & Leave Integration**: Prorated salary calculations based on monthly attendance and unpaid leaves.

---

## 17. Author & Acknowledgments

- **Developer**: Sathwik Bogam
- **Project**: Assessment 3 — Payroll Management System
- **Technologies**: React, Node.js, Express.js, MySQL, Vite
