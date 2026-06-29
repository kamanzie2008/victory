# VASIRAMS — Victoir Academy Student Information, Results & Academic Management System

Full-stack school management system: Node.js/Express + MySQL + React/Vite.

## Quick Start

### 1. Database
```sql
CREATE DATABASE vasirams;
mysql -u root -p vasirams < backend/src/config/schema.sql
```

### 2. Backend
```bash
cd backend && cp .env.example .env   # fill in DB credentials
npm install && npm start             # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend && cp .env.example .env
npm install && npm run dev           # http://localhost:5173
```

## Default Login
| Username    | Password | Role        |
|-------------|----------|-------------|
| superadmin  | password | Super Admin |

## Roles
- **Super Admin** — full system access, audit logs
- **DOS** — academic operations, approve marks, generate reports, promote students
- **Teacher** — enter marks for assigned classes/subjects only

## System Workflow
1. Admin creates academic year → DOS opens Term 1
2. DOS registers students & assigns teachers to class+subject
3. Teachers log in → select year/term/period/class/subject → enter marks
4. Teacher submits → DOS reviews missing marks → DOS approves & locks
5. DOS generates report cards (printable) → promotes students at year end

## Term Lock Rules
- Terms: future → open → closed (only one open at a time)
- Closed term = marks entry disabled for all teachers
- Approved marks = teacher edit disabled even in open term

## Grade Scale
| Score  | Grade | Remark    |
|--------|-------|-----------|
| 75–100 | A     | Excellent |
| 65–74  | B     | Very Good |
| 50–64  | C     | Good      |
| 40–49  | D     | Fair      |
| 0–39   | F     | Fail      |

## Marks Structure
- CAT (Continuous Assessment): max 40
- Exam: max 60  
- Total: max 100 (auto-calculated)
- Grade: auto-assigned by system

## Tech Stack
- Backend: Node.js, Express, MySQL2, JWT, bcryptjs, uuid
- Frontend: React 19, Vite, React Router v7, Recharts, Lucide React, React Hot Toast
