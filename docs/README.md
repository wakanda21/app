# HireFlow — Dokumentasi

Dokumentasi lengkap aplikasi e-recruitment **HireFlow** (React + FastAPI + MongoDB + AI Claude Sonnet 4.5).

## Daftar Isi
1. [Arsitektur & Struktur Folder](./ARCHITECTURE.md)
2. [Dokumentasi Fungsi Backend](./FUNCTIONS_BACKEND.md)
3. [Dokumentasi Fungsi Frontend](./FUNCTIONS_FRONTEND.md)
4. [API Reference](./API.md)
5. [Deployment ke Cloud Perusahaan](./DEPLOYMENT.md)
6. [Setup AI di Cloud Perusahaan (tanpa Universal Key)](./AI_SETUP.md)
7. [Operasional & Maintenance](./OPERATIONS.md)

---

## Quick Reference

| Item | Nilai |
|---|---|
| Frontend | React 19, Shadcn UI, Tailwind, port `3000` |
| Backend | FastAPI (Python 3.11+), port `8001`, semua endpoint diawali `/api` |
| Database | MongoDB (URL via `MONGO_URL`, nama DB via `DB_NAME`) |
| File Storage | Emergent Object Storage (REST) — bisa diganti S3/MinIO |
| AI Model | `claude-sonnet-4-5-20250929` via `emergentintegrations` (universal key) — bisa diganti API Anthropic langsung / Azure OpenAI / Local |
| Auth | JWT (HS256) + bcrypt; cookie httpOnly + Bearer token |
| Email | Resend (opsional, no-op jika `RESEND_API_KEY` kosong) |
| Admin default | `admin@erecruit.com` / `admin123` (auto-seed) |

## URL Saat Ini (Preview)
- Frontend: `https://recruit-flow-95.preview.emergentagent.com`
- Backend health: `https://recruit-flow-95.preview.emergentagent.com/api/health`
