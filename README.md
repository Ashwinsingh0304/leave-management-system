# 🚀 LeaveFlow — Leave Management & Approval Workflow System

> **i-SOFTZONE Phase 4 Industry Project**  
> A production-grade HRMS Leave Management System built with Node.js, React, and PostgreSQL.

---

## 📋 Table of Contents
- [Project Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Architecture](#architecture)
- [Database Design](#database)
- [Local Setup](#local-setup)
- [Docker Setup](#docker)
- [GitHub Setup](#github)
- [Deployment (Render.com)](#deployment)
- [API Documentation](#api-docs)
- [Demo Credentials](#demo)

---

## 🎯 Project Overview <a name="overview"></a>

LeaveFlow simulates how real HRMS systems like SAP, Oracle HRMS, and Zoho People manage employee leave workflows with multi-level approvals, audit trails, and analytics.

**Workflow:**
```
Employee Applies → Manager Reviews → HR Final Approval → Balance Updated → Audit Log Created
```

---

## 🛠 Tech Stack <a name="tech-stack"></a>

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Tailwind CSS, Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16 |
| Auth | JWT (jsonwebtoken), bcryptjs |
| API Docs | Swagger (OpenAPI 3.0) |
| Deployment | Render.com (Backend + DB + Frontend) |
| CI/CD | GitHub Actions |
| Containerization | Docker + Docker Compose |

---

## ✅ Features <a name="features"></a>

- 🔐 **JWT Authentication** with role-based access (Admin / HR / Manager / Employee)
- 📝 **Leave Application** with smart business-day calculation
- ✅ **Multi-level Approval** — Manager → HR → Final
- 📊 **Leave Balance Tracking** with real-time updates via DB transactions
- 📜 **Audit Logs** — every action timestamped and tracked
- 🔔 **Notifications** — real-time in-app notification bell
- 📈 **Dashboard Analytics** with Recharts visualizations
- 📑 **HR Reports** — department-wise, employee-wise, monthly trends, top absentees
- 🛡️ **Input Validation** with express-validator
- 📖 **Swagger API Documentation**
- 🐳 **Docker** containerized deployment
- ⚡ **CI/CD** via GitHub Actions

---

## 🏗 Architecture <a name="architecture"></a>

```
┌─────────────────────────────────────────────────────────────┐
│                     React Frontend (Port 3000)              │
│  Pages: Login, Dashboard, Apply Leave, My Leaves,          │
│         Approvals, Reports, Employees, Departments          │
│  Context: AuthContext  │  Hooks: useLeave, useAuth, ...    │
└─────────────────────────────┬───────────────────────────────┘
                              │ HTTP / REST API
┌─────────────────────────────▼───────────────────────────────┐
│                  Express Backend (Port 5000)                 │
│  Routes → Controllers → Services → Repositories             │
│  Middleware: Auth JWT, Validation, Rate Limit, Helmet        │
│  Swagger UI: /api-docs                                       │
└─────────────────────────────┬───────────────────────────────┘
                              │ pg Pool
┌─────────────────────────────▼───────────────────────────────┐
│                  PostgreSQL Database                          │
│  Tables: users, departments, leave_types, leave_balance,    │
│          leave_applications, approval_history, notifications │
│  Transactions: BEGIN → UPDATE Balance + INSERT Audit → COMMIT│
└─────────────────────────────────────────────────────────────┘
```

---

## 🗄 Database Design <a name="database"></a>

### Tables & Relationships

```sql
users ──────────────────────────────────────────────┐
  id, name, email, password, role                   │
  department_id → departments.id                    │
  manager_id → users.id (self-referencing)          │
                                                    │
leave_balance                                       │
  employee_id → users.id                            │
  leave_type_id → leave_types.id                    │
  available_days (GENERATED COLUMN)                 │
                                                    │
leave_applications                                  │
  employee_id → users.id                            │
  manager_id → users.id                             │
  leave_type_id → leave_types.id                    │
  status: pending → manager_approved → approved     │
                                                    │
approval_history (AUDIT LOG)                        │
  leave_id → leave_applications.id                  │
  approved_by → users.id                            │
  action, remarks, created_at                       │
```

### SQL Concepts Demonstrated
- ✅ Complex JOINs (5-table queries)
- ✅ Aggregate Functions (COUNT, SUM, AVG, MAX, MIN)
- ✅ GROUP BY with HAVING
- ✅ Subqueries (above-average absence query)
- ✅ Window Functions (ROW_NUMBER, RANK, DENSE_RANK)
- ✅ GENERATED columns (available_days)
- ✅ Transactions (BEGIN / COMMIT / ROLLBACK)
- ✅ CTE (WITH clause in top absentees query)
- ✅ Indexes for performance

---

## 💻 Local Setup <a name="local-setup"></a>

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm 9+

### Step 1 — Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/leave-management.git
cd leave-management

# Install all dependencies
npm run install:all
```

### Step 2 — PostgreSQL Setup

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE leave_management_db;
\q
```

### Step 3 — Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=leave_management_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_super_secret_key_min_32_chars
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

### Step 4 — Run Migrations & Seed

```bash
cd backend
npm run db:migrate   # Creates all tables
npm run db:seed      # Inserts demo data
```

### Step 5 — Start Development Servers

```bash
# From root directory — runs both simultaneously
npm run dev

# OR separately:
npm run dev:backend   # http://localhost:5000
npm run dev:frontend  # http://localhost:3000
```

---

## 🐳 Docker Setup <a name="docker"></a>

```bash
# Build and run everything with one command
docker-compose up --build

# Run in background
docker-compose up -d --build

# Run DB migrations after containers start
docker exec leave_mgmt_api node src/config/migrate.js
docker exec leave_mgmt_api node src/config/seed.js

# Stop everything
docker-compose down

# Stop and remove volumes (reset DB)
docker-compose down -v
```

Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Swagger Docs: http://localhost:5000/api-docs

---

## 📂 GitHub Setup <a name="github"></a>

### Initialize and Push

```bash
cd leave-management

# Initialize git
git init
git add .
git commit -m "feat: initial commit - Leave Management System"

# Create repo on GitHub (github.com → New Repository)
# Name: leave-management-system

# Add remote and push
git remote add origin https://github.com/YOUR_USERNAME/leave-management-system.git
git branch -M main
git push -u origin main
```

### GitHub Repository Secrets (for CI/CD)

Go to: **GitHub Repo → Settings → Secrets → Actions → New secret**

| Secret Name | Value |
|------------|-------|
| `RENDER_API_KEY` | Your Render.com API Key |
| `RENDER_BACKEND_SERVICE_ID` | Render backend service ID |
| `RENDER_FRONTEND_SERVICE_ID` | Render frontend service ID |

---

## 🌐 Deployment on Render.com <a name="deployment"></a>

### Method 1: Auto-Deploy via render.yaml (Recommended)

1. Push code to GitHub
2. Go to [render.com](https://render.com) → **New → Blueprint**
3. Connect your GitHub repo
4. Render reads `render.yaml` and creates all services automatically
5. Add env vars in Render dashboard

### Method 2: Manual Setup

#### A) Create PostgreSQL Database
1. Render Dashboard → **New → PostgreSQL**
2. Name: `leave-management-db`
3. Plan: Free
4. Copy the **Internal Database URL**

#### B) Deploy Backend API
1. **New → Web Service**
2. Connect GitHub repo
3. **Root Directory:** `backend`
4. **Runtime:** Node
5. **Build Command:** `npm install`
6. **Start Command:** `node src/config/migrate.js && node src/config/seed.js && node src/server.js`
7. **Environment Variables:**
   ```
   NODE_ENV=production
   DB_HOST=<from postgres service>
   DB_PORT=5432
   DB_NAME=leave_management_db
   DB_USER=<from postgres>
   DB_PASSWORD=<from postgres>
   JWT_SECRET=<generate a strong random string>
   JWT_EXPIRE=7d
   FRONTEND_URL=https://your-frontend.onrender.com
   ```
8. Deploy!

#### C) Deploy Frontend
1. **New → Static Site**
2. Connect same GitHub repo
3. **Root Directory:** `frontend`
4. **Build Command:** `npm install && npm run build`
5. **Publish Directory:** `build`
6. **Environment Variable:**
   ```
   REACT_APP_API_URL=https://your-backend.onrender.com/api
   ```
7. **Redirects/Rewrites:** Add `/* → /index.html` (200 rewrite)
8. Deploy!

### After Deployment

Your live URLs will be:
- 🌐 **Frontend:** `https://leave-management-app.onrender.com`
- 🔌 **API:** `https://leave-management-api.onrender.com`
- 📖 **Swagger:** `https://leave-management-api.onrender.com/api-docs`

---

## 📖 API Documentation <a name="api-docs"></a>

Swagger UI available at: `http://localhost:5000/api-docs`

### Key Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | ❌ | Login |
| POST | `/api/auth/register` | Admin/HR | Register user |
| GET | `/api/auth/profile` | ✅ | Get profile |
| GET | `/api/auth/users` | Admin/HR/Manager | List users |
| GET | `/api/leaves/types` | ✅ | Leave types |
| POST | `/api/leaves/apply` | Employee/Manager/HR | Apply leave |
| GET | `/api/leaves/my` | ✅ | My leave history |
| GET | `/api/leaves` | Manager/HR/Admin | All leaves |
| GET | `/api/leaves/:id` | ✅ | Leave details + history |
| PUT | `/api/leaves/:id/manager-action` | Manager/Admin | Approve/Reject |
| PUT | `/api/leaves/:id/hr-action` | HR/Admin | Final approve/reject |
| PUT | `/api/leaves/:id/cancel` | Employee | Cancel leave |
| GET | `/api/analytics/dashboard` | ✅ | Dashboard stats |
| GET | `/api/analytics/leave-balance` | ✅ | Leave balance |
| GET | `/api/analytics/department-report` | HR/Admin | Dept report |
| GET | `/api/analytics/monthly-trend` | HR/Admin/Manager | Monthly trend |
| GET | `/api/analytics/top-absentees` | HR/Admin | Absentee list |

---

## 🔑 Demo Credentials <a name="demo"></a>

| Role | Email | Password |
|------|-------|----------|
| 👑 Admin | admin@company.com | Password@123 |
| 👩‍💼 HR | hr@company.com | Password@123 |
| 👨‍💼 Manager | manager@company.com | Password@123 |
| 👤 Employee | employee@company.com | Password@123 |

---

## 📁 Project Structure

```
leave-management/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js       # pg Pool + withTransaction()
│   │   │   ├── migrate.js        # DB schema creation
│   │   │   ├── seed.js           # Demo data
│   │   │   └── swagger.js        # Swagger config
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── leaveController.js
│   │   │   └── analyticsController.js
│   │   ├── middleware/
│   │   │   ├── auth.js           # JWT verify + role check
│   │   │   ├── validation.js     # express-validator rules
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.js           # + Swagger JSDoc
│   │   │   ├── leaves.js
│   │   │   └── analytics.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── leaveService.js   # Transactions here
│   │   │   └── analyticsService.js # Complex SQL here
│   │   └── server.js
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/ProtectedRoute.jsx
│   │   │   ├── common/index.jsx   # Button, Card, Table, Modal...
│   │   │   └── layout/Layout.jsx  # Sidebar + Header
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # useAuth hook
│   │   ├── hooks/
│   │   │   └── index.js           # useLeave, useDashboard...
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ApplyLeavePage.jsx
│   │   │   ├── MyLeavesPage.jsx
│   │   │   ├── ApprovalsPage.jsx  # Manager & HR
│   │   │   ├── ReportsPage.jsx
│   │   │   ├── EmployeesPage.jsx
│   │   │   └── DepartmentsPage.jsx
│   │   ├── services/
│   │   │   └── api.js             # Axios + interceptors
│   │   └── App.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── .github/workflows/ci-cd.yml   # GitHub Actions
├── docker-compose.yml
├── render.yaml                    # Render.com blueprint
└── README.md
```

---

## 🎓 Learning Outcomes

This project demonstrates:

1. **Database Transactions** — `BEGIN/COMMIT/ROLLBACK` for atomic leave approval
2. **ACID Properties** — All-or-nothing leave approval + balance update
3. **Complex SQL** — JOINs, subqueries, window functions, CTEs
4. **Layered Architecture** — Routes → Controllers → Services (business logic) → DB
5. **Context API** — Global auth state with `useAuth()` hook
6. **Custom Hooks** — `useLeave()`, `useLeaveBalance()`, `useNotifications()`
7. **Reusable Components** — Button, Table, Modal, Card, StatusBadge
8. **JWT Security** — Token-based auth with role guards
9. **Audit Trail** — Every action logged with actor, role, timestamp
10. **Production Deployment** — Docker + Render.com + CI/CD pipeline

---

*Built with ❤️ for i-SOFTZONE Phase 4 Training*
