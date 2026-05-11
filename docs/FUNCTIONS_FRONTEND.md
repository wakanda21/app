# Dokumentasi Fungsi Frontend

Aplikasi React 19 + React Router 7 + Shadcn UI + Tailwind. Setiap file utama dijelaskan di bawah.

---

## 1. Entry Points

### `src/index.js`
- ReactDOM mount root `<App/>` ke `#root`. Tidak ada logika tambahan.

### `src/App.js`
- Wrap aplikasi dengan `<AuthProvider>` dan `<BrowserRouter>`.
- Definisikan **routes**:

| Path | Komponen | Akses |
|---|---|---|
| `/` | `LandingPage` | Publik |
| `/jobs/:id` | `JobDetailPage` | Publik |
| `/jobs/:id/apply` | `ApplyPage` | Login (any role) |
| `/login` | `LoginPage` | Publik (auto-redirect jika sudah login) |
| `/dashboard` | `ApplicantDashboard` | `role=applicant` |
| `/admin` | `AdminLayout` (parent) | `role=admin` |
| `/admin` (index) | `AdminOverview` | admin |
| `/admin/jobs` | `AdminJobs` | admin |
| `/admin/applications` | `AdminApplications` | admin |
| `/admin/applications/:id` | `AdminApplicationDetail` | admin |

- `<Shell>` membungkus konten dengan `<Header/>` + (optional) `<Footer/>`. Footer disembunyikan di rute `/admin/*`.
- `<Toaster/>` (sonner) untuk notifikasi.

---

## 2. `src/lib/api.js`

### `apiClient` (axios instance)
- `baseURL = REACT_APP_BACKEND_URL/api`
- `withCredentials: true` (untuk cookie)
- Interceptor menambahkan header `Authorization: Bearer <token>` dari `localStorage.token` jika ada.

### `formatApiError(err) → string`
- Konversi `err.response.data.detail` menjadi string yang aman di-render React.
- Menangani: string biasa, array `[{msg}]` dari FastAPI 422, object `{msg}`. Untuk apa pun yang lain, `String(detail)`.

---

## 3. `src/context/AuthContext.jsx`

`AuthProvider` menyediakan:

| Field | Tipe | Penjelasan |
|---|---|---|
| `user` | `null \| false \| object` | `null` = sedang cek, `false` = guest, `object` = user login |
| `loading` | `bool` | true saat fetch `/me` awal |
| `login(email, password)` | async | POST `/auth/login`, simpan token ke localStorage |
| `register({email, password, name, phone})` | async | POST `/auth/register` |
| `logout()` | async | POST `/auth/logout`, hapus token |
| `refresh()` | async | Re-fetch `/auth/me` |

**Hook `useAuth()`**: shortcut `useContext(AuthContext)`.

---

## 4. Komponen Bersama (`src/components/`)

### `Header.jsx`
- Sticky header dengan `backdrop-blur-xl bg-white/80`.
- Menu berbeda untuk guest / applicant / admin.
- `data-testid`: `site-header`, `header-logo`, `nav-jobs`, `nav-dashboard`, `nav-admin`, `header-login-btn`, `header-register-btn`, `header-logout-btn`, `user-name`.

### `Footer.jsx`
- Footer statis dengan brand + link kategori. Disembunyikan di rute admin.

### `JobCard.jsx`
- Card link untuk satu pekerjaan. Hover: `-translate-y-1` + border biru. `data-testid="job-card-{id}"`.

### `StatusBadge.jsx`
- Render badge warna sesuai status (`pending`, `review`, `interview`, `accepted`, `rejected`). Kelas CSS didefinisikan di `index.css`.

### `ProtectedRoute.jsx`
- Props: `children`, optional `role`.
- Jika `loading` → render placeholder. Jika `!user` → redirect ke `/login?next=<path>`. Jika `role` tidak cocok → redirect ke `/`.

---

## 5. Halaman Publik

### `pages/LandingPage.jsx`
State utama: `jobs`, `q`, `location`, `type`, `category`.
- `fetchJobs()` — GET `/api/jobs?only_open=true&…filter`
- `onSearch(e)` — submit form pencarian → re-fetch.
- Layout: hero kiri + image kanan, feature strip, grid job, CTA admin.

### `pages/JobDetailPage.jsx`
- Fetch single job dari URL param. Render detail + tombol Apply (disabled jika status `closed`).
- Navigasi ke `/jobs/:id/apply` ketika diklik.

### `pages/ApplyPage.jsx`
State: `form` (4 field text), `cv` (File), `drag`, `submitting`, `success`.
- `onFile(file)` — validasi tipe (pdf/doc/docx/txt) + ukuran (≤ 8 MB).
- `onDrop(e)` — drag-and-drop ke dropzone.
- `onSubmit(e)` — bangun `FormData` lalu POST `/api/applications` multipart. Sukses → tampilkan state success dengan link ke dashboard.

### `pages/LoginPage.jsx`
- Single form yang bisa toggle antara `login` dan `register` (via state `mode` atau query `?mode=register`).
- Setelah berhasil login, auto-redirect ke `next` URL (jika ada), atau ke `/admin` / `/dashboard` berdasarkan role.

### `pages/ApplicantDashboard.jsx`
- Fetch `/api/applications/mine`.
- Render timeline: 1 card per aplikasi dengan status badge dan AI score (jika sudah dianalisa).

---

## 6. Halaman Admin

### `pages/admin/AdminLayout.jsx`
- 2-kolom: sidebar + outlet. Sidebar punya 3 NavLink (Overview, Jobs, Applications) dengan active state.

### `pages/admin/AdminOverview.jsx`
- Fetch `/api/admin/stats` → render 4 stat card + grid status breakdown + recent applications + side panel AI promo.

### `pages/admin/AdminJobs.jsx`
State: `jobs`, `open` (dialog), `editing` (job yang sedang diedit, null = create), `form`, `saving`.
- `fetchJobs()` — GET `/api/jobs`
- `openCreate()` / `openEdit(job)` — buka dialog
- `onSave()` — POST atau PUT
- `onDelete(job)` — konfirmasi browser → DELETE

### `pages/admin/AdminApplications.jsx`
State: `apps`, `jobs`, `status`, `jobId`.
- `fetchAll()` — parallel `Promise.all` GET applications + jobs.
- Filter via 2 Shadcn `Select` (job & status). Sinkron ke URL search params.

### `pages/admin/AdminApplicationDetail.jsx`
Komponen kecil: **`ScoreRing`** — SVG lingkaran dengan stroke `dasharray` proporsional ke `score`, warna otomatis (hijau ≥75, oranye ≥50, merah <50).
- `fetchApp()` — GET `/api/applications/:id`
- `onAnalyze()` — POST `/api/applications/:id/analyze`, update state.
- `onStatusChange(newStatus)` — PUT `/api/applications/:id/status`.
- CV link memakai URL: `${API}/applications/:id/cv` (browser akan kirim cookie + Authorization via interceptor).

---

## 7. Styling Tema (`src/index.css`)

Token utama (CSS variables):
```css
--brand: #002FA7;          /* primer biru Klein */
--brand-hover: #002480;
--ai-accent: #FF6B00;      /* aksen AI */
--ai-subtle: #FFF0E6;
```

Font: **Cabinet Grotesk** (display) + **IBM Plex Sans** (body) + **JetBrains Mono** (monospace).

Utility class custom:
- `.grid-bg` — pola grid biru tipis (untuk hero & sidebar login)
- `.dashed-dropzone` — dropzone CV
- `.badge-{status}` — variant warna badge
- `.job-card` — hover translate-y + border biru

---

## 8. Konvensi Penting

1. **Semua API call** lewat `apiClient` (axios), bukan `fetch` langsung. Header auth otomatis terisi.
2. **Token disimpan di localStorage** (`localStorage.token`) sebagai backup; cookie httpOnly juga di-set server-side.
3. **`data-testid`** wajib pada setiap element interaktif (button, input, link, row tabel) — kebab-case.
4. **Routing**: gunakan `<Link>` untuk semua navigasi internal, tidak boleh `<a href>` ke route React.
5. **Error UX**: pakai `toast.error(formatApiError(err))` agar pesan dari FastAPI 422 tetap aman.
