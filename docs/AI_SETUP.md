# Setup AI di Cloud Perusahaan

> Pertanyaan umum: **"Bagaimana cara download AI ke cloud perusahaan?"**
>
> Jawaban singkat: **Anda tidak benar-benar "men-download" model AI**, kecuali jika Anda mau self-host model open-source (LLaMA, Mistral, Qwen, dll). Pilihan paling umum adalah **mengganti penyedia LLM** dari Emergent Universal Key ke kredensial langsung yang dimiliki perusahaan (Anthropic / OpenAI / Azure OpenAI / Google Vertex). Dokumen ini menjelaskan **3 jalur** beserta perubahan kodenya.

---

## Ringkasan Pilihan

| Jalur | Yang Anda Butuhkan | Latency | Privasi Data | Biaya |
|---|---|---|---|---|
| **A. Emergent Universal Key** (default sekarang) | `EMERGENT_LLM_KEY` | normal | Data lewat Emergent proxy | Pay-as-you-go via saldo Emergent |
| **B. Anthropic Direct** (rekomendasi paling cepat) | `ANTHROPIC_API_KEY` dari console.anthropic.com | normal | Data langsung ke Anthropic | Bayar ke Anthropic |
| **C. Azure OpenAI / Bedrock** (cloud perusahaan) | Endpoint + API key Azure/AWS | normal | Data tetap di tenant Anda | Bayar via Azure/AWS |
| **D. Self-hosted (open-source)** | GPU server + Ollama/vLLM | tergantung GPU | 100% on-prem | Hanya biaya infrastruktur |

---

## Jalur A — Tetap Pakai Emergent Universal Key

Tidak ada yang perlu diubah. Pastikan saldo Universal Key cukup di dashboard Emergent (Profile → Universal Key → Add Balance). Cocok untuk staging atau usage rendah.

---

## Jalur B — Pindah ke Anthropic Direct

Paling minimal kode-nya — model **`claude-sonnet-4-5-20250929`** sama persis dengan yang sekarang kita pakai.

### B.1 Dapatkan API key
1. Daftar di https://console.anthropic.com
2. Buat API key (Settings → API Keys → Create Key). Format: `sk-ant-…`
3. Top-up saldo (Anthropic membebankan per token).

### B.2 Tambahkan env
```env
ANTHROPIC_API_KEY=sk-ant-xxxxx
```
Hapus `EMERGENT_LLM_KEY` agar tidak ambigu.

### B.3 Update `backend/requirements.txt`
Tambahkan: `anthropic>=0.40.0` (lihat versi terbaru). Lalu `pip install -r requirements.txt`.

### B.4 Ganti `backend/services/ai_analysis.py`
Ganti seluruh fungsi `analyze_match` menjadi:

```python
import os
import anthropic
# ... (helper extract_text_from_pdf / docx / parse_json tetap sama)

async def analyze_match(job, application, cv_text, session_id):
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise RuntimeError("ANTHROPIC_API_KEY not configured")

    client = anthropic.AsyncAnthropic(api_key=api_key)
    prompt = USER_TEMPLATE.format(... seperti sebelumnya ...)

    msg = await client.messages.create(
        model="claude-sonnet-4-5-20250929",
        max_tokens=2000,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}],
    )
    raw = msg.content[0].text
    data = _parse_json(raw)
    # clamp score ...
    return data
```

Tidak butuh `emergentintegrations` lagi (boleh dihapus dari requirements jika tidak dipakai modul lain).

Restart backend: `sudo supervisorctl restart backend` (atau `systemctl restart hireflow-backend`).

---

## Jalur C — Azure OpenAI / AWS Bedrock

Cocok jika perusahaan **sudah punya kontrak cloud** dan butuh **kepatuhan regional** (data tidak boleh keluar tenant).

### Opsi C.1 — Azure OpenAI
> Catatan: Azure OpenAI hanya menyediakan model OpenAI (GPT-4o, GPT-5.x). Jika harus tetap Claude, pakai **AWS Bedrock**.

1. Aktifkan Azure OpenAI resource di Azure Portal.
2. Deploy model (mis. `gpt-4o`) → catat *deployment name*.
3. Tambah ke `.env`:
   ```env
   AZURE_OPENAI_API_KEY=...
   AZURE_OPENAI_ENDPOINT=https://yourname.openai.azure.com
   AZURE_OPENAI_DEPLOYMENT=gpt-4o
   AZURE_OPENAI_API_VERSION=2024-10-21
   ```
4. Install: `pip install openai>=1.50.0`.
5. Ubah `analyze_match`:
   ```python
   from openai import AsyncAzureOpenAI

   client = AsyncAzureOpenAI(
       api_key=os.environ["AZURE_OPENAI_API_KEY"],
       azure_endpoint=os.environ["AZURE_OPENAI_ENDPOINT"],
       api_version=os.environ["AZURE_OPENAI_API_VERSION"],
   )
   resp = await client.chat.completions.create(
       model=os.environ["AZURE_OPENAI_DEPLOYMENT"],
       response_format={"type": "json_object"},
       messages=[
           {"role": "system", "content": SYSTEM_PROMPT},
           {"role": "user",   "content": prompt},
       ],
       temperature=0.2,
   )
   data = _parse_json(resp.choices[0].message.content)
   ```

### Opsi C.2 — AWS Bedrock (Claude di AWS)
Claude tersedia di AWS Bedrock dengan model ID `anthropic.claude-sonnet-4-5-20250929-v1:0` (verifikasi nama terbaru di console AWS).

```python
import boto3, json
bedrock = boto3.client("bedrock-runtime", region_name=os.environ["AWS_REGION"])

body = json.dumps({
    "anthropic_version": "bedrock-2023-05-31",
    "max_tokens": 2000,
    "system": SYSTEM_PROMPT,
    "messages": [{"role": "user", "content": prompt}],
})
resp = bedrock.invoke_model(
    modelId="anthropic.claude-sonnet-4-5-20250929-v1:0",
    body=body, contentType="application/json"
)
raw = json.loads(resp["body"].read())["content"][0]["text"]
data = _parse_json(raw)
```

> Boto3 belum punya async-native untuk Bedrock — bungkus dengan `await asyncio.to_thread(...)` agar tidak blocking.

---

## Jalur D — Self-host Model Open Source (benar-benar "download AI")

Cocok untuk perusahaan dengan kebijakan **data tidak boleh keluar jaringan internal**.

### D.1 Pilih model
- **Llama 3.3 70B Instruct** — kualitas mendekati Claude Sonnet (butuh ≥80GB VRAM atau quantized 35GB+).
- **Qwen 2.5 32B Instruct** — efisien, support Bahasa Indonesia bagus (~24GB VRAM Q4).
- **Mistral Small 3 (24B)** — ringan, akurasi cukup baik.
- **Llama 3.1 8B Instruct** — bisa jalan di 1 GPU consumer (mis. RTX 4090, 16GB) — kualitas turun.

### D.2 Pilih runtime
| Runtime | Kelebihan | Cara |
|---|---|---|
| **Ollama** | Plug & play, gratis | `ollama pull llama3.3 && ollama serve` |
| **vLLM** | Throughput tinggi, OpenAI-compatible API | `vllm serve meta-llama/Llama-3.3-70B-Instruct` |
| **Text Generation Inference (TGI)** | HuggingFace official | `docker run … ghcr.io/huggingface/text-generation-inference` |
| **LM Studio** | UI desktop, mudah testing | klik & download |

### D.3 Contoh: Ollama di server perusahaan

1. Provision VM dengan GPU (mis. AWS EC2 `g5.2xlarge` / on-prem GPU server).
2. Install Ollama:
   ```bash
   curl -fsSL https://ollama.com/install.sh | sh
   ollama pull llama3.3:70b-instruct   # ~40GB download
   sudo systemctl enable --now ollama  # default listen :11434
   ```
3. Tambah env di backend:
   ```env
   OLLAMA_URL=http://gpu-server:11434
   OLLAMA_MODEL=llama3.3:70b-instruct
   ```
4. Ubah `analyze_match` (Ollama support OpenAI-compatible endpoint):
   ```python
   from openai import AsyncOpenAI

   client = AsyncOpenAI(
       base_url=f"{os.environ['OLLAMA_URL']}/v1",
       api_key="ollama"   # dummy, tidak divalidasi
   )
   resp = await client.chat.completions.create(
       model=os.environ["OLLAMA_MODEL"],
       messages=[
           {"role": "system", "content": SYSTEM_PROMPT},
           {"role": "user",   "content": prompt},
       ],
       temperature=0.2,
       response_format={"type": "json_object"},   # didukung Ollama v0.4+
   )
   raw = resp.choices[0].message.content
   data = _parse_json(raw)
   ```
5. Restart backend → test endpoint `/api/applications/{id}/analyze`.

### D.4 Performa & Tuning Tips
- Pastikan GPU **dedicated**; jangan share dengan workload lain.
- Untuk model 70B, gunakan **quantization Q4_K_M** agar muat 1×A100 80GB / 2×3090.
- Tambahkan **timeout** di backend (mis. 60s) — model lokal bisa lambat saat warm-up.
- Pertimbangkan **caching hasil analisa** karena re-analyze cukup mahal.
- Untuk multi-user concurrency, pakai **vLLM** (lebih baik daripada Ollama untuk traffic tinggi).

### D.5 Estimasi Biaya On-Prem
| Hardware | Model size | Investasi awal |
|---|---|---|
| 1× RTX 4090 (24GB) | Llama 8B / Qwen 14B Q4 | ~Rp 30 jt |
| 1× A100 80GB | Llama 70B Q4 | ~Rp 200-300 jt |
| 2× A100 80GB | Llama 70B FP16 | ~Rp 500 jt |
| AWS `g5.2xlarge` (cloud, sewa) | Llama 13B | ~$1.2/jam |

---

## Pola Umum: Tambah "Provider Switch"

Untuk membuat aplikasi mudah pindah-pindah provider, refactor `services/ai_analysis.py`:

```python
PROVIDER = os.environ.get("AI_PROVIDER", "emergent")  # emergent | anthropic | azure | ollama

async def analyze_match(job, application, cv_text, session_id):
    if PROVIDER == "emergent":
        return await _analyze_emergent(...)
    if PROVIDER == "anthropic":
        return await _analyze_anthropic(...)
    if PROVIDER == "azure":
        return await _analyze_azure(...)
    if PROVIDER == "ollama":
        return await _analyze_ollama(...)
    raise RuntimeError(f"Unknown AI_PROVIDER: {PROVIDER}")
```

Dengan begitu, perpindahan provider cukup ganti env `AI_PROVIDER=...` tanpa redeploy kode.

---

## Verifikasi Setelah Pindah Provider

1. Restart backend.
2. Cek log: tidak ada error import.
3. Jalankan tes manual:
   ```bash
   curl -b cookies.txt -X POST https://host/api/applications/<ID>/analyze
   ```
4. Pastikan response punya field `score`, `summary`, `strengths`, `gaps`, `recommendation`.
5. Cek UI: buka `/admin/applications/<ID>` dan klik **Run AI analysis**.

---

## Kebijakan Privasi & Compliance

Saat memilih provider, pertimbangkan:

| Hal | Emergent | Anthropic | Azure | AWS Bedrock | Self-host |
|---|---|---|---|---|---|
| Data CV keluar negara? | ✅ ya | ✅ ya (US) | ❌ bisa pilih region | ❌ bisa pilih region | ❌ tidak |
| Data dipakai training? | ❌ tidak | ❌ tidak (kecuali opt-in) | ❌ tidak | ❌ tidak | ❌ tidak |
| GDPR / UU PDP friendly | tergantung kontrak | ya | ya | ya | terbaik |
| Audit log? | terbatas | ya | full | full | full |

Untuk perusahaan dengan **kebijakan ketat UU PDP Indonesia**, rekomendasi: **Jalur C (Azure region Jakarta)** atau **Jalur D (on-prem)**.
