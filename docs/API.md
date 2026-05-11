# API Reference

Base URL: `https://<host>/api`

Semua response dalam JSON. Auth memakai **cookie httpOnly `access_token`** atau **header `Authorization: Bearer <token>`**.

---

## Auth

### `POST /api/auth/register`
**Body**:
```json
{ "email": "user@test.com", "password": "secret1", "name": "User", "phone": "0812…" }
```
**Response 200**:
```json
{
  "user": { "id":"…","email":"…","name":"…","role":"applicant","phone":"…","created_at":"…" },
  "token": "<jwt>"
}
```
**Error**: 400 jika email sudah terdaftar.

### `POST /api/auth/login`
**Body**: `{ "email":"…", "password":"…" }`. Response sama dengan register. Error 401 jika salah.

### `POST /api/auth/logout`
Hapus cookie. Response: `{"ok":true}`.

### `GET /api/auth/me`
Auth wajib. Response: `UserPublic`.

---

## Jobs

### `GET /api/jobs`
Public. Query params:

| Param | Tipe | Catatan |
|---|---|---|
| `q` | string | regex case-insensitive di `title/company/description` |
| `location` | string | regex case-insensitive |
| `type` | string | exact (`Full-time` / `Part-time` / `Contract` / `Internship`) |
| `category` | string | exact, case-insensitive |
| `status` | string | `open` / `closed` |
| `only_open` | bool | shortcut untuk `status=open` |

**Response**: array of `Job` (dengan `applications_count`).

### `GET /api/jobs/{id}`
Public. 404 jika tidak ada.

### `POST /api/jobs` _(admin)_
**Body**: `JobCreate` (title, company, location, type, category, description, requirements, [salary_range], [status]).

### `PUT /api/jobs/{id}` _(admin)_
Body: subset dari Job (partial update).

### `DELETE /api/jobs/{id}` _(admin)_
Cascade hapus applications.

---

## Applications

### `POST /api/applications`
Auth: opsional (login mengikatkan applicant_id).
**Content-Type**: `multipart/form-data`. Fields:

| Field | Tipe |
|---|---|
| `job_id` | string |
| `full_name` | string |
| `email` | string |
| `phone` | string |
| `experience_years` | int |
| `cover_letter` | string |
| `cv` | file (.pdf / .doc / .docx / .txt, ≤ 8 MB) |

**Response 200**: object aplikasi yang baru dibuat.

### `GET /api/applications/mine` _(applicant)_
Array aplikasi user, masing-masing dilengkapi `job` (subset).

### `GET /api/applications` _(admin)_
Query: `job_id`, `status`. Sama struktur.

### `GET /api/applications/{id}` _(admin atau pemilik)_

### `PUT /api/applications/{id}/status` _(admin)_
Body: `{ "status": "review" }` (pending|review|interview|accepted|rejected).

### `POST /api/applications/{id}/analyze` _(admin)_
Trigger AI. Response **AIAnalysis**:
```json
{
  "score": 78,
  "summary": "…",
  "strengths": ["…","…"],
  "gaps": ["…"],
  "skills_matched": ["React","TypeScript"],
  "skills_missing": ["GraphQL"],
  "recommendation": "Good Match",
  "analyzed_at": "2026-…"
}
```

### `GET /api/applications/{id}/cv` _(admin atau pemilik)_
Stream binary CV dengan `Content-Disposition: inline`.

---

## Admin Stats

### `GET /api/admin/stats`
Response:
```json
{
  "total_jobs": 4,
  "open_jobs": 4,
  "total_applications": 0,
  "applications_by_status": { "pending":0,"review":0,"interview":0,"accepted":0,"rejected":0 },
  "recent_applications": []
}
```

---

## Contoh cURL

```bash
# Login admin
curl -c cookies.txt -X POST https://host/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@erecruit.com","password":"admin123"}'

# Buat job
curl -b cookies.txt -X POST https://host/api/jobs \
  -H "Content-Type: application/json" \
  -d '{"title":"Backend Engineer","company":"X","location":"Jakarta","type":"Full-time","category":"Engineering","description":"…","requirements":"…","salary_range":"…"}'

# Apply (multipart)
curl -b cookies.txt -X POST https://host/api/applications \
  -F "job_id=<JOB_ID>" \
  -F "full_name=John" \
  -F "email=john@test.com" \
  -F "phone=08123" \
  -F "experience_years=5" \
  -F "cover_letter=Saya tertarik…" \
  -F "cv=@/path/cv.pdf"

# Analisa AI
curl -b cookies.txt -X POST https://host/api/applications/<ID>/analyze
```
