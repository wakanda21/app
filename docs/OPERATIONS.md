# Operasional & Maintenance

## 1. Menjalankan Aplikasi (Development Lokal Emergent)

Semua service di-manage oleh **supervisor**:

```bash
sudo supervisorctl status          # status semua service
sudo supervisorctl restart backend # restart backend setelah ubah .env
sudo supervisorctl restart frontend
```

> Hot reload sudah aktif untuk backend (uvicorn `--reload`) dan frontend (webpack-dev-server). Hanya perlu manual restart jika edit `.env` atau install dependency baru.

## 2. Logging

```bash
# Backend
tail -f /var/log/supervisor/backend.out.log
tail -f /var/log/supervisor/backend.err.log

# Frontend
tail -f /var/log/supervisor/frontend.out.log
tail -f /var/log/supervisor/frontend.err.log
```

Di production sebaiknya forward log ke central logging (CloudWatch / Loki / ELK).

## 3. MongoDB

### Akses shell
```bash
mongosh "mongodb://localhost:27017/erecruitment_db"
> db.users.find({role:"admin"})
> db.jobs.countDocuments({status:"open"})
> db.applications.find({}, {full_name:1, status:1, ai_analysis:0}).sort({applied_at:-1}).limit(10)
```

### Backup harian
```bash
mongodump --uri "$MONGO_URL" --db "$DB_NAME" --out /backups/$(date +%F)
# Upload ke S3 / GCS dengan rclone atau aws cli
```

### Index yang sudah dibuat (otomatis di startup)
- `users.email` (unique)
- `jobs.created_at`
- `applications.job_id`
- `applications.applicant_id`

Tambahkan index manual jika perlu (mis. `applications.status` saat data > 100k).

## 4. Manajemen User

### Reset password admin
1. Stop backend.
2. Edit `ADMIN_PASSWORD` di `.env`.
3. Start backend → admin akan otomatis di-update saat startup (`_seed_admin` mendeteksi perbedaan password).

### Promote applicant menjadi admin
```bash
mongosh
> db.users.updateOne({email:"user@x.com"}, {$set:{role:"admin"}})
```

### Hapus user
```bash
> db.users.deleteOne({email:"x@y.com"})
> db.applications.deleteMany({applicant_id:"<USER_ID>"})
```

## 5. Manajemen File CV

CV disimpan di Object Storage dengan path:
```
{APP_NAME}/cv/{user_id_or_guest}/{uuid}.{ext}
```

- **Tidak ada delete API** di Emergent Object Storage. Untuk "hapus", pakai pattern soft-delete: tandai `applications.cv_deleted=true` dan abaikan saat fetch.
- Untuk S3/MinIO, bisa `boto3 delete_object` langsung.
- Pertimbangkan **lifecycle rule** (Glacier / arsip setelah 1 tahun) untuk hemat storage.

## 6. Monitoring

### Endpoint health check
```
GET /api/health → {"status":"ok","time":"..."}
```
Pakai ini untuk:
- Kubernetes `livenessProbe` & `readinessProbe`
- Uptime Robot / Pingdom
- AWS App Runner / Cloud Run health check

### Metrik yang patut di-monitor
| Metrik | Threshold |
|---|---|
| Backend p95 latency | < 800 ms (selain endpoint `/analyze`) |
| Latency `/analyze` | 3-15 s (AI call) — wajar |
| Error rate 5xx | < 1% |
| Mongo connection pool | < 80% |
| Object Storage error 403 | retry otomatis (sudah ada) |
| Saldo Universal Key / Anthropic | > 7 hari runway |

## 7. Update Aplikasi (Zero Downtime)

1. Bangun image/build baru.
2. Jalankan migrasi data (jika ada perubahan skema).
3. Untuk **Kubernetes**: `kubectl rollout restart deployment/backend` (rolling update).
4. Untuk **single VM**: blue-green dengan dua direktori `/opt/hireflow-blue` & `/opt/hireflow-green`, ubah symlink + reload nginx.

## 8. Test Otomatis

Backend pytest:
```bash
cd /app/backend
PYTHONPATH=. pytest tests/ -v
```

Hasil saat ini: **25/25 passing**.

## 9. Troubleshooting

| Gejala | Kemungkinan Penyebab | Solusi |
|---|---|---|
| Frontend tampil tapi API 502 | Backend mati | `supervisorctl status backend`, cek log |
| Login admin gagal | Password di-update di `.env` belum direstart | Restart backend |
| Upload CV 500 | Object Storage init gagal | Cek `EMERGENT_LLM_KEY` valid, restart backend |
| AI analyze 500 / parse error | Model mengembalikan teks non-JSON | Cek `raw_response` di log; pertimbangkan turunkan suhu / minta JSON eksplisit |
| CORS error di browser | `CORS_ORIGINS` tidak cocok dengan domain frontend | Tambah origin di `.env`, restart |
| Cookie tidak ke-set di production | Lupa set `secure=True` & SameSite=None ketika cross-domain | Edit `_set_cookie` di `routers/auth.py` |
| Email tidak terkirim | `RESEND_API_KEY` kosong atau sender belum verified | Set key + verifikasi domain pengirim |
| Job list lambat | Mongo tidak punya index `applications.job_id` | Sudah ada by default; tambahkan di status jika perlu |

## 10. Disaster Recovery

| Aset | Backup | RTO target | RPO target |
|---|---|---|---|
| MongoDB | `mongodump` harian → S3 | < 1 jam | 24 jam |
| Object Storage (CV) | S3 versioning / replication ke region lain | < 4 jam | 0 (jika versioning) |
| Application code | Git tag + container registry | < 30 menit | 0 |
| Env / Secrets | Vault / SSM Parameter Store | < 1 jam | 0 |

## 11. Roadmap

Lihat [`/app/memory/PRD.md`](../memory/PRD.md) untuk backlog P1/P2.
