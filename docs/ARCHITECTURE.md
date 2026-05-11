# Arsitektur & Struktur Folder

## Diagram Tingkat Tinggi
```
┌────────────────┐         HTTPS         ┌──────────────────┐
│  Browser       │  ────────────────▶    │  Ingress / LB    │
│  (React App)   │                       │  (Nginx / K8s)   │
└────────────────┘                       └────────┬─────────┘
                                                  │
                                ┌─────────────────┼──────────────────┐
                                │                                    │
                                ▼                                    ▼
                       ┌─────────────────┐               ┌────────────────────┐
                       │ Frontend (3000) │               │ Backend (8001)     │
                       │ React + Tailwind│               │ FastAPI + Uvicorn  │
                       └─────────────────┘               └─────┬──────────────┘
                                                               │
                          ┌────────────────────┬───────────────┼──────────────────┐
                          │                    │               │                  │
                          ▼                    ▼               ▼                  ▼
                  ┌──────────────┐     ┌─────────────┐  ┌──────────────┐  ┌──────────────┐
                  │   MongoDB    │     │ Object      │  │  AI Provider │  │  Resend      │
                  │  (users,     │     │ Storage     │  │  Anthropic   │  │  (email)     │
                  │   jobs,      │     │  (CV files) │  │  Claude 4.5  │  │              │
                  │   applic.)   │     │             │  │              │  │              │
                  └──────────────┘     └─────────────┘  └──────────────┘  └──────────────┘
```

## Routing Ingress
- `/*` (path apa pun **tanpa** prefix `/api`) → service Frontend port 3000
- `/api/*` → service Backend port 8001

Konvensi ini **wajib** dipertahankan agar Kubernetes ingress + reverse proxy berfungsi.

## Struktur Folder

```
/app
├── backend/
│   ├── server.py                    # FastAPI entry point, startup seed, CORS, router mount
│   ├── auth_utils.py                # bcrypt + JWT + dependency get_current_user / admin
│   ├── models.py                    # Pydantic schemas (User, Job, Application, AIAnalysis)
│   ├── routers/
│   │   ├── auth.py                  # /api/auth/{register,login,logout,me}
│   │   ├── jobs.py                  # /api/jobs CRUD
│   │   ├── applications.py          # /api/applications (multipart upload, list, status, analyze, cv)
│   │   └── admin.py                 # /api/admin/stats
│   ├── services/
│   │   ├── storage.py               # Emergent Object Storage (init/put/get)
│   │   ├── ai_analysis.py           # Claude Sonnet 4.5 + extract_cv_text
│   │   └── email_service.py         # Resend transactional emails
│   ├── tests/
│   │   └── backend_test.py          # Pytest suite (25 tests)
│   ├── requirements.txt
│   └── .env                         # MONGO_URL, JWT_SECRET, ADMIN_*, EMERGENT_LLM_KEY, RESEND_API_KEY
│
├── frontend/
│   ├── package.json
│   ├── tailwind.config.js
│   ├── public/
│   ├── src/
│   │   ├── App.js                   # Routes + AuthProvider + Toaster
│   │   ├── index.js                 # ReactDOM mount
│   │   ├── index.css                # Tailwind layers + font imports + variabel CSS warna
│   │   ├── App.css
│   │   ├── lib/
│   │   │   ├── api.js               # Axios client + formatApiError
│   │   │   └── utils.js             # cn() (clsx + tailwind-merge)
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Login, register, logout, fetchMe
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── JobCard.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── ui/                  # Shadcn UI primitives (button, input, dialog, …)
│   │   └── pages/
│   │       ├── LandingPage.jsx
│   │       ├── JobDetailPage.jsx
│   │       ├── ApplyPage.jsx
│   │       ├── LoginPage.jsx
│   │       ├── ApplicantDashboard.jsx
│   │       └── admin/
│   │           ├── AdminLayout.jsx
│   │           ├── AdminOverview.jsx
│   │           ├── AdminJobs.jsx
│   │           ├── AdminApplications.jsx
│   │           └── AdminApplicationDetail.jsx
│   └── .env                         # REACT_APP_BACKEND_URL
│
├── docs/                            # ← anda di sini
├── memory/
│   ├── PRD.md
│   └── test_credentials.md
└── README.md
```

## Aliran Data — Apply Pekerjaan
```
User memilih job ──▶ Klik Apply ──▶ /jobs/:id/apply
        │
        └─ (jika belum login) redirect /login?next=…
                │
                └─ Setelah login, lanjut ke form Apply
                       │
                       └─ Submit (multipart/form-data + file CV)
                              │
                              ▼
                       POST /api/applications
                              │
                ┌─────────────┼──────────────────────┐
                ▼             ▼                      ▼
        Validasi tipe   Upload CV ke           Simpan dokumen
        & ukuran file   Object Storage          ke Mongo
                              │
                              └──▶ async send_email() (Resend)
                              └──▶ Response sukses ke frontend
```

## Aliran Data — AI Compatibility Analysis
```
Admin di /admin/applications/:id ──▶ Klik "Run AI analysis"
                                              │
                                              ▼
                                POST /api/applications/:id/analyze
                                              │
                       1. Ambil application + job dari Mongo
                       2. Ambil CV bytes dari Object Storage
                       3. Extract teks (pypdf untuk PDF / python-docx untuk DOCX)
                       4. Kirim ke Claude Sonnet 4.5 dgn prompt JSON-schema
                       5. Parse hasil JSON
                       6. Simpan ke applications.ai_analysis
                                              │
                                              ▼
                                   Return JSON ke frontend
                                              │
                                              ▼
                                Render ScoreRing + Strengths + Gaps
```
