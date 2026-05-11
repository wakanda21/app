# Dokumentasi Fungsi Backend

Setiap modul beserta fungsi-fungsinya didokumentasikan di sini. Format: **nama fungsi → tujuan → parameter → return**.

---

## 1. `backend/server.py`

### `_seed_admin()` _(async)_
- **Tujuan**: Menyemai user admin pertama kali aplikasi berjalan. Jika admin sudah ada tapi password di `.env` berubah, akan di-update.
- **Parameter**: tidak ada (membaca `ADMIN_EMAIL` & `ADMIN_PASSWORD` dari env).
- **Return**: tidak ada (insert/update Mongo).
- **Dipanggil dari**: event `startup`.

### `_seed_sample_jobs()` _(async)_
- **Tujuan**: Mengisi 4 contoh lowongan jika koleksi `jobs` masih kosong (untuk demo).
- **Return**: tidak ada.
- **Dipanggil dari**: event `startup`. Aman dipanggil berulang (idempotent).

### `on_startup()` / `on_shutdown()` _(async)_
- **Tujuan**: 
  - Startup: bikin index MongoDB (`users.email` unique, `jobs.created_at`, `applications.job_id`, `applications.applicant_id`), seed admin & job, init Object Storage.
  - Shutdown: tutup koneksi Motor.

### Endpoint `GET /api/` dan `GET /api/health`
- **Tujuan**: liveness probe.
- **Return**: `{ "status": "ok", "time": "<iso>" }`.

---

## 2. `backend/auth_utils.py`

### `hash_password(password: str) → str`
- Hash password pakai **bcrypt** dengan random salt. Return hash sebagai string (`$2b$…`).

### `verify_password(plain: str, hashed: str) → bool`
- Cek password plain terhadap hash bcrypt.

### `get_jwt_secret() → str`
- Ambil `JWT_SECRET` dari environment. Raise `KeyError` jika belum diset (fail-fast).

### `create_access_token(user_id: str, email: str, role: str) → str`
- Buat token JWT (HS256) dengan payload `{sub, email, role, exp, type:"access"}`. Berlaku 24 jam (`ACCESS_TOKEN_MINUTES`).

### `decode_token(token: str) → dict`
- Decode + verify JWT. Raise `HTTPException(401)` jika expired/invalid.

### `_extract_token(request) → Optional[str]`
- Ambil token dari **cookie `access_token`** terlebih dahulu, fallback ke header `Authorization: Bearer <token>`.

### `get_current_user(request) → dict` _(async, FastAPI dependency)_
- Dependency yang mengembalikan user dict dari Mongo. Tolak request jika tidak ada token / user tidak ditemukan.
- Dipakai oleh semua endpoint yang butuh autentikasi.

### `get_current_admin(user = Depends(get_current_user)) → dict` _(async)_
- Wrapper di atas `get_current_user` yang menolak jika `role != "admin"` (HTTP 403).

### `get_optional_user(request) → Optional[dict]` _(async)_
- Sama dengan `get_current_user` tapi **tidak melempar error** jika tidak ada token. Berguna untuk endpoint yang bisa diakses guest **dan** user (mis. POST /api/applications agar applicant_id otomatis terisi jika login).

---

## 3. `backend/routers/auth.py`

| Endpoint | Fungsi | Behaviour |
|---|---|---|
| `POST /api/auth/register` | `register(payload, response)` | Email di-normalisasi lowercase. Tolak jika sudah ada. Hash password. Insert dokumen. Buat access token, set cookie httpOnly, return `{user, token}`. |
| `POST /api/auth/login` | `login(payload, response)` | Cari user by email. `verify_password()`. Jika valid, set cookie + return `{user, token}`. Kembalikan 401 jika gagal. |
| `POST /api/auth/logout` | `logout(response)` | Hapus cookie `access_token`. |
| `GET /api/auth/me` | `me(user = Depends(get_current_user))` | Return data user (tanpa password_hash). |

**`_set_cookie(response, token)`**: helper yang men-set cookie dengan flag `httponly=True, samesite="lax", max_age=86400`.

---

## 4. `backend/routers/jobs.py`

| Endpoint | Fungsi | Detail |
|---|---|---|
| `GET /api/jobs` | `list_jobs(q, location, type, category, status, only_open)` | Public. Filter berbasis regex case-insensitive untuk `q`, `location`, `category`. Hitung `applications_count` per job. |
| `GET /api/jobs/{id}` | `get_job(job_id)` | Public. 404 jika tidak ada. |
| `POST /api/jobs` | `create_job(payload, admin)` | Admin only. Generate UUID, simpan `created_at` ISO. |
| `PUT /api/jobs/{id}` | `update_job(job_id, payload, admin)` | Admin only. Hanya field non-null yang di-update. |
| `DELETE /api/jobs/{id}` | `delete_job(job_id, admin)` | Admin only. Cascade: hapus semua aplikasi untuk job tsb. |

---

## 5. `backend/routers/applications.py`

### `_ext(filename: str) → str`
Helper kecil: ambil ekstensi file (lowercase).

### `POST /api/applications` → `create_application(...)`
- **Form fields**: `job_id`, `full_name`, `email`, `phone`, `experience_years`, `cover_letter`, file `cv`.
- **Auth**: opsional (guest boleh, tapi UI sudah memaksa login).
- **Validasi**:
  - Job harus ada & status `open`.
  - Content-type CV: PDF / DOC / DOCX / TXT.
  - Ukuran max 8 MB; tidak boleh kosong.
- **Side effect**:
  - Upload CV ke Object Storage dengan path `{APP_NAME}/cv/{user|guest}/{uuid}.{ext}`.
  - Async kirim email `application_received` (no-op jika RESEND_API_KEY kosong).

### `GET /api/applications/mine`
- Auth wajib. Return semua aplikasi milik user yang login. Setiap item digabung dengan info job (`title, company, location, type, category, salary_range, status`).

### `GET /api/applications` (admin)
- Filter optional: `job_id`, `status`. Gabung info job.

### `GET /api/applications/{id}`
- Auth wajib. Admin selalu boleh; applicant hanya boleh jika `applicant_id == user.id`.

### `PUT /api/applications/{id}/status` (admin)
- Validasi `status ∈ {pending, review, interview, accepted, rejected}`. Update Mongo. Async kirim email `status_update`.

### `POST /api/applications/{id}/analyze` (admin)
- Ambil application & job. Download CV → extract text (PDF/DOCX) → kirim ke Claude Sonnet 4.5 → parse JSON → simpan ke `applications.ai_analysis`.
- Return objek `{score, summary, strengths, gaps, skills_matched, skills_missing, recommendation, analyzed_at}`.

### `GET /api/applications/{id}/cv`
- Auth wajib (admin atau pemilik). Stream CV langsung dari Object Storage dengan `Content-Disposition: inline`.

---

## 6. `backend/routers/admin.py`

### `GET /api/admin/stats` → `admin_stats(admin)`
- Hitung:
  - `total_jobs`, `open_jobs`
  - `total_applications`
  - `applications_by_status` (dict 5 status)
  - `recent_applications` (5 terbaru, dengan info job ringkas)

---

## 7. `backend/services/storage.py` (Object Storage)

### `init_storage() → str`
- Panggil `POST /init` ke Emergent Object Storage sekali, simpan `storage_key` di module-level. Idempotent (cached).

### `put_object(path, data, content_type) → dict`
- PUT bytes ke path. Jika 403 (storage_key expired) → reset & retry sekali. Return metadata (`path, size, etag`).

### `get_object(path) → (bytes, content_type)`
- GET bytes. Auto-reauth retry sama seperti `put_object`.

> **Catatan**: Jika nanti ingin pindah ke **AWS S3 / MinIO**, lihat [DEPLOYMENT.md](./DEPLOYMENT.md) bagian "Mengganti Object Storage".

---

## 8. `backend/services/ai_analysis.py`

### `extract_text_from_pdf(content: bytes) → str`
- Parse PDF dengan `pypdf`. Return semua teks halaman digabung.

### `extract_text_from_docx(content: bytes) → str`
- Parse DOCX dengan `python-docx`. Return text dari paragraf.

### `extract_cv_text(content, content_type, filename) → str`
- Dispatcher: pilih extractor berdasarkan content-type/ekstensi. Fallback decode UTF-8 untuk file teks.

### `_parse_json(raw: str) → dict`
- Bersihkan code fences markdown (`​```json … ​````), ambil substring antara `{` pertama dan `}` terakhir, lalu `json.loads`.

### `analyze_match(job, application, cv_text, session_id) → dict` _(async)_
- Inisialisasi `LlmChat` dari `emergentintegrations` dengan model `claude-sonnet-4-5-20250929`.
- Bentuk prompt dari template `USER_TEMPLATE` (potong CV ke 12 000 karakter agar muat context).
- Kirim ke Claude → parse JSON → clamp `score` ke 0-100.
- Jika parse gagal → return struktur kosong + simpan `raw_response` agar bisa diperiksa.

> **Untuk ganti provider AI** (mis. Anthropic langsung / Azure OpenAI / lokal): lihat [AI_SETUP.md](./AI_SETUP.md).

---

## 9. `backend/services/email_service.py`

### `_enabled() → bool`
- `True` jika `RESEND_API_KEY` ada di env.

### `send_email(to, subject, html) → bool` _(async)_
- Pakai `asyncio.to_thread(resend.Emails.send, …)` supaya tidak blocking event loop FastAPI.
- Jika `RESEND_API_KEY` kosong → log saja dan return `False`. **Tidak melempar error.**

### `application_received_html(name, job_title, company) → str`
### `status_update_html(name, job_title, status) → str`
- Template HTML inline-CSS untuk email transactional.

---

## 10. `backend/models.py`

Berisi semua skema Pydantic. Tujuan utama: **validasi input** dan **bentuk response yang aman** (tanpa `password_hash`, tanpa Mongo `_id`).

| Model | Untuk |
|---|---|
| `UserPublic` | Response user (tanpa password) |
| `RegisterRequest` / `LoginRequest` | Body register & login |
| `AuthResponse` | `{user, token}` |
| `JobBase` / `JobCreate` / `JobUpdate` / `Job` | Skema lowongan |
| `ApplicationCreate` | (tidak dipakai langsung — multipart form dibaca manual) |
| `ApplicationStatusUpdate` | `{status}` |
| `AIAnalysis` | Output AI |
| `Application` | Skema aplikasi lamaran |
| `AdminStats` | Response statistik admin |
