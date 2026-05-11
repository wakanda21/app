# HireFlow — E-Recruitment Platform

## Original problem statement
Buatkan aplikasi e-recruitment lengkap dengan login admin, dashboard, landing page yang berisi lowongan, form apply lowongan beserta upload dokumen, crud lowongan, list applying dimana ada fungsi lihat dilangkapi dengan ai yang menganalisis kecocokan, dan fungsi lainnya.

## User choices captured
- Stack: React + FastAPI + MongoDB (env constraint)
- AI: Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`) via Emergent Universal Key
- CV storage: Emergent Object Storage
- Auth: JWT custom (email + password, bcrypt)
- Extras: application status, filter & search, email notifications (Resend wired but key skipped)

## User personas
- **Applicant**: browses jobs publicly, creates an account, applies with a CV, tracks status from a personal dashboard.
- **Admin**: manages job openings (CRUD), reviews applications, runs AI compatibility analysis, updates statuses.

## Core requirements
- Public landing page with hero, search and filters
- Job list + job detail + application form with CV upload (PDF/DOC/DOCX/TXT, ≤ 8 MB)
- JWT auth, applicant register + login, admin seeding from env
- Applicant dashboard for application timeline
- Admin: overview stats, jobs CRUD, applicant table with filters, application detail with AI analysis & status changes
- AI analysis: score 0–100, summary, strengths, gaps, matched/missing skills, recommendation
- Email notifications on submit + status change (Resend; no-op if key absent)

## Implemented (2026-02-XX)
- Backend (FastAPI):
  - `/api/auth/{register,login,logout,me}`
  - `/api/jobs` CRUD with admin guard
  - `/api/applications` multipart upload; `/mine`, `/{id}`, `/status`, `/analyze`, `/cv`
  - `/api/admin/stats`
  - Object storage init + put/get
  - Claude Sonnet 4.5 via emergentintegrations
  - PDF/DOCX text extraction
  - Admin + sample job seeding
- Frontend (React 19 + Shadcn + Tailwind):
  - Landing, Job detail, Apply (dropzone), Login/Register, Applicant Dashboard
  - Admin Layout + Overview + Jobs CRUD dialog + Applications table + Application detail with AI score ring
  - data-testid on every interactive element
- Swiss high-contrast theme (Cabinet Grotesk + IBM Plex Sans, #002FA7 primary, #FF6B00 AI accent)

## Tested (iteration_1)
- Backend pytest: 25/25 passing (auth, jobs CRUD, applications upload, AI analyze, stats, CV download)
- Frontend Playwright: landing/filters/job-detail/apply-redirect/admin-login/admin-nav verified

## Backlog
### P1
- Switch token precedence (Bearer first, cookie fallback) — minor
- Enforce auth on POST /api/applications (currently optional) — minor
- Add Resend API key + verified sender domain for live emails
### P2
- Saved searches / job alerts for applicants
- Bulk actions on applications (admin)
- Interview scheduling & notes per application
- Public company profile pages
- Resume parsing autofill (use AI to pre-fill form fields)

## Next tasks
- Production polish: replace CORS `*` with explicit origins
- Add pagination on admin tables once data grows
- Optional: applicant message thread per application
