# HSIS University Registrar Portal — Frontend (`registrar-portal`)

React and Tailwind CSS web application providing role-tailored workspaces for Students, Advisors, Instructors, Registrars, and System Administrators.

---

## Tech Stack

- **Framework:** React 18 (JSX), Vite
- **Styling & Icons:** Tailwind CSS, Font Awesome
- **Production Serving:** Multi-stage Docker build served via Nginx with `/api` reverse proxy to `registrar-backend`

---

## Portal Workspaces

- **Student Academic Portal (`Dashboard.jsx`):**
  - Live semester course catalog with prerequisite badges, seat availability, waitlist positions, and add/drop deadline locks.
  - Interactive **GPA Simulator** (Term & Cumulative scope with preset scenarios) and **Credit Standing Meter**.
  - **Weekly Class Timetable**, **Degree Audit & Graduation Petition** tracker, **Course Override Petitions**, and **Hold Clearance Requests**.
  - **Official Transcript** viewer, one-click PDF download, SMTP email dispatch modal, **Final Exam Admission Slip**, and **Tuition & Fees Statement**.
- **Registrar, Advisor & Admin Console (`AdminDashboard.jsx`):**
  - Real-time **Registrar Analytics** KPIs and utilization CSV exports.
  - **Course Catalog & Section Manager** with bulk CSV import wizard, instructor assignment, weighted gradebook modal, batch grading toolbar, and final exam scheduler.
  - **Final Exam Conflict & Hall Occupancy Matrix** with master timetable CSV export.
  - **Advisor Approval Queue**, **Hold Clearance & Override Petition Review**, **Academic Standing Evaluator**, and **Graduation Conferral Review**.
  - **Bursar Tuition Ledger** with student account management, payment receipt issuance, fee/waiver posting, and automated `FINANCIAL` hold synchronization.
  - **System Audit Log Inspector** with category, actor, date-range, and keyword filtering plus RFC-4180 CSV export.
- **Faculty Portal (`InstructorDashboard.jsx`):**
  - Assigned teaching schedule, live class rosters, weighted gradebook scoring, and printable **Exam Proctor Sign-In Sheets**.
- **Public Verification Portal:**
  - Instant verification of official transcript codes (`HSIS-YYYY-XXXXXXXX`) without authentication.

---

## Quick Start

### Local Development
```powershell
copy .env.example .env
npm install
npm run dev