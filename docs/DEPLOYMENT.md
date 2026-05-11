# Panduan Deployment ke Cloud Perusahaan

Dokumen ini menjelaskan cara mengemas aplikasi HireFlow agar bisa dijalankan di server / cloud perusahaan Anda sendiri (AWS, GCP, Azure, on-premise, dsb).

> **Konsep utama**: aplikasi terdiri dari **3 service** — Frontend (Node static), Backend (Python FastAPI), dan MongoDB. Plus 1 service eksternal (Object Storage untuk file CV). Semua bisa dijalankan di 1 VM, di beberapa VM, atau di Kubernetes/ECS.

---

## 1. Persiapan Sumber Kode

Pastikan repository terdiri dari struktur seperti pada [ARCHITECTURE.md](./ARCHITECTURE.md). Tag versi dengan git:
```bash
git tag v1.0.0
git push --tags
```

---

## 2. Variabel Environment yang Wajib

### Backend (`backend/.env`)
| Key | Wajib | Contoh / Catatan |
|---|---|---|
| `MONGO_URL` | ✅ | `mongodb+srv://user:pass@cluster.mongodb.net` atau `mongodb://mongo:27017` |
| `DB_NAME` | ✅ | `hireflow_prod` |
| `CORS_ORIGINS` | ✅ | `https://app.perusahaan.com` (jangan pakai `*` di production) |
| `JWT_SECRET` | ✅ | random 64-char hex. Generate: `python -c "import secrets;print(secrets.token_hex(32))"` |
| `ADMIN_EMAIL` | ✅ | `admin@perusahaan.com` |
| `ADMIN_PASSWORD` | ✅ | Password awal (ubah setelah login pertama) |
| `APP_NAME` | ✅ | Prefix path Object Storage. `hireflow` |
| `EMERGENT_LLM_KEY` | opsional | Hanya jika tetap pakai universal key Emergent |
| `ANTHROPIC_API_KEY` | opsional | Jika ganti ke Anthropic langsung (lihat [AI_SETUP.md](./AI_SETUP.md)) |
| `OBJECT_STORAGE_BACKEND` | opsional | `emergent` / `s3` / `minio` (jika menambahkan adapter) |
| `S3_BUCKET`, `S3_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | opsional | Jika ganti ke S3/MinIO |
| `RESEND_API_KEY` | opsional | Untuk email Resend |
| `SENDER_EMAIL` | opsional | Default `onboarding@resend.dev` |

### Frontend (`frontend/.env`)
| Key | Wajib | Contoh |
|---|---|---|
| `REACT_APP_BACKEND_URL` | ✅ | `https://api.app.perusahaan.com` (HARUS lengkap dengan https) |

> **Penting**: build React me-replace `process.env.REACT_APP_*` saat _build time_, bukan runtime. Jadi setiap kali URL backend berubah, build ulang frontend.

---

## 3. Opsi A — Deploy ke 1 VM (Linux, paling sederhana)

Cocok untuk staging / internal company app skala kecil. Stack: Ubuntu 22.04 + Nginx + Systemd.

### 3.1 Instalasi dasar
```bash
sudo apt update && sudo apt install -y python3.11 python3.11-venv nodejs yarn nginx mongodb-org
sudo systemctl enable --now mongod
```

### 3.2 Backend
```bash
cd /opt/hireflow/backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
# Install emergentintegrations jika tetap pakai Universal Key
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

Buat `/etc/systemd/system/hireflow-backend.service`:
```ini
[Unit]
Description=HireFlow Backend (FastAPI)
After=network.target mongod.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/hireflow/backend
EnvironmentFile=/opt/hireflow/backend/.env
ExecStart=/opt/hireflow/backend/.venv/bin/uvicorn server:app --host 0.0.0.0 --port 8001 --workers 2
Restart=always

[Install]
WantedBy=multi-user.target
```
Aktifkan: `sudo systemctl daemon-reload && sudo systemctl enable --now hireflow-backend`.

### 3.3 Frontend
```bash
cd /opt/hireflow/frontend
yarn install
REACT_APP_BACKEND_URL=https://app.perusahaan.com yarn build
# Hasil build ada di ./build/ — file statis siap di-serve Nginx
```

### 3.4 Nginx (reverse proxy)
`/etc/nginx/sites-available/hireflow`:
```nginx
server {
    listen 443 ssl http2;
    server_name app.perusahaan.com;

    ssl_certificate     /etc/letsencrypt/live/app.perusahaan.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.perusahaan.com/privkey.pem;

    # Frontend (file statis)
    root /opt/hireflow/frontend/build;
    index index.html;
    location / {
        try_files $uri /index.html;
    }

    # Backend (semua /api/* di-proxy ke uvicorn)
    location /api/ {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        # naikkan untuk upload CV
        client_max_body_size 10M;
        proxy_read_timeout 60s;
    }
}
```
Aktifkan + restart:
```bash
sudo ln -s /etc/nginx/sites-available/hireflow /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```
SSL bisa pakai Let's Encrypt: `sudo certbot --nginx -d app.perusahaan.com`.

---

## 4. Opsi B — Docker Compose

Buat `Dockerfile.backend`, `Dockerfile.frontend`, dan `docker-compose.yml` di root.

### `Dockerfile.backend`
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
COPY backend/ .
EXPOSE 8001
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
```

### `Dockerfile.frontend`
```dockerfile
# 1. build
FROM node:20-alpine AS build
WORKDIR /app
COPY frontend/package.json frontend/yarn.lock ./
RUN yarn install --frozen-lockfile
COPY frontend/ .
ARG REACT_APP_BACKEND_URL
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL
RUN yarn build

# 2. serve
FROM nginx:1.27-alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

`nginx.conf` minimal:
```nginx
server {
  listen 80;
  root /usr/share/nginx/html;
  location / { try_files $uri /index.html; }
}
```

### `docker-compose.yml`
```yaml
version: "3.9"
services:
  mongo:
    image: mongo:7
    volumes: [mongo-data:/data/db]
    restart: unless-stopped

  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    env_file: backend/.env
    environment:
      - MONGO_URL=mongodb://mongo:27017
    depends_on: [mongo]
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
      args:
        REACT_APP_BACKEND_URL: https://app.perusahaan.com
    restart: unless-stopped

  proxy:
    image: nginx:1.27-alpine
    ports: ["443:443", "80:80"]
    volumes:
      - ./nginx-proxy.conf:/etc/nginx/conf.d/default.conf:ro
      - /etc/letsencrypt:/etc/letsencrypt:ro
    depends_on: [frontend, backend]

volumes:
  mongo-data:
```

`nginx-proxy.conf` mirip dengan opsi A bagian 3.4, tapi `proxy_pass` ke `http://backend:8001` dan `try_files` mengarah ke service `frontend`.

Jalankan:
```bash
docker compose up -d --build
```

---

## 5. Opsi C — Kubernetes

Buat 4 Deployment + Service: `frontend`, `backend`, `mongodb`, dan Ingress untuk routing.

**Inti routing Ingress** (mis. NGINX Ingress):
```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: hireflow
  annotations:
    nginx.ingress.kubernetes.io/proxy-body-size: "10m"
spec:
  tls:
    - hosts: [app.perusahaan.com]
      secretName: hireflow-tls
  rules:
    - host: app.perusahaan.com
      http:
        paths:
          - path: /api(/|$)(.*)
            pathType: ImplementationSpecific
            backend:
              service:
                name: backend
                port: { number: 8001 }
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend
                port: { number: 80 }
```

Tips:
- `JWT_SECRET`, `ADMIN_PASSWORD`, `EMERGENT_LLM_KEY`/`ANTHROPIC_API_KEY` masukkan ke **Kubernetes Secret**, bukan ConfigMap.
- MongoDB di-production: pakai **MongoDB Atlas** atau StatefulSet dengan PersistentVolume + backup harian (mongodump → S3).
- `replicas: 2+` untuk backend dan frontend. Backend stateless, aman di-scale.

---

## 6. Cloud Managed Services (saran cepat)

| Komponen | Saran |
|---|---|
| Frontend | Vercel / Netlify / Cloudflare Pages / S3+CloudFront |
| Backend | AWS App Runner / Google Cloud Run / Azure Container Apps / Render |
| MongoDB | MongoDB Atlas (free tier 512MB, paid mulai $9/bln) |
| Object Storage | AWS S3 / GCS / Azure Blob / MinIO self-hosted |
| Email | Resend / AWS SES / SendGrid |
| Domain & SSL | Cloudflare (gratis SSL + WAF) |

### Contoh: Backend di Google Cloud Run
```bash
gcloud builds submit --tag gcr.io/PROJECT/hireflow-backend backend/
gcloud run deploy hireflow-backend \
  --image gcr.io/PROJECT/hireflow-backend \
  --region asia-southeast2 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars MONGO_URL=...,DB_NAME=hireflow,JWT_SECRET=...,ADMIN_EMAIL=...,ADMIN_PASSWORD=...,EMERGENT_LLM_KEY=... \
  --memory 1Gi --cpu 1 --max-instances 5
```

### Contoh: Frontend di Vercel
1. Import repo ke Vercel.
2. Root directory: `frontend/`. Framework: `Create React App`.
3. Build command: `yarn build`. Output: `build`.
4. Environment Variable: `REACT_APP_BACKEND_URL = https://<URL-Cloud-Run>`.
5. Deploy.

---

## 7. Mengganti Object Storage (Emergent → S3/MinIO)

Saat ini `backend/services/storage.py` memanggil API Emergent. Untuk pindah ke S3:

```python
# backend/services/storage_s3.py
import os, boto3
from botocore.config import Config

s3 = boto3.client(
    "s3",
    region_name=os.environ["S3_REGION"],
    aws_access_key_id=os.environ["AWS_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["AWS_SECRET_ACCESS_KEY"],
    config=Config(s3={"addressing_style": "virtual"}),
)
BUCKET = os.environ["S3_BUCKET"]

def put_object(path, data, content_type):
    s3.put_object(Bucket=BUCKET, Key=path, Body=data, ContentType=content_type)
    return {"path": path, "size": len(data)}

def get_object(path):
    r = s3.get_object(Bucket=BUCKET, Key=path)
    return r["Body"].read(), r.get("ContentType", "application/octet-stream")

def init_storage():
    return True  # no-op
```

Lalu ganti `from services.storage import …` di `routers/applications.py` menjadi `storage_s3`. Untuk MinIO sama saja, hanya tambah `endpoint_url=os.environ["S3_ENDPOINT"]`.

---

## 8. Checklist Sebelum Go-Live

- [ ] `JWT_SECRET` diganti (jangan pakai default).
- [ ] `ADMIN_PASSWORD` di-rotasi setelah login pertama.
- [ ] `CORS_ORIGINS` di-set ke domain spesifik (jangan `*`).
- [ ] Cookie cookie di-set `secure=True` di production (edit `_set_cookie` di `routers/auth.py`).
- [ ] HTTPS aktif (Let's Encrypt / managed cert).
- [ ] MongoDB di-backup harian.
- [ ] Object Storage / S3 punya lifecycle policy untuk CV (mis. arsip setelah 1 tahun).
- [ ] AI provider key sudah benar (lihat [AI_SETUP.md](./AI_SETUP.md)).
- [ ] Resend / SES sender domain ter-verifikasi.
- [ ] Logging dikirim ke central log (CloudWatch / Datadog / Loki).
- [ ] `application_count` & search di endpoint Jobs di-optimasi dengan index Mongo bila data besar.
