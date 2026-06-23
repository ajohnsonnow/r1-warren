# Self-Hosted Backend Deployment Guide

**Last updated:** June 15, 2026

## Overview

The Self-Hosted Backend is a FastAPI server that runs on your self-hosted workstation. It provides:
- **LLM inference** (local vLLM, Ollama, LM Studio)
- **Image generation** (ComfyUI FLUX, ControlNet, etc.)
- **Video generation** (HunyuanVideo, Wan2.2, LTX-Video)
- **Audio/Music** (ACE-Step, MusicGen, TTS)
- **Rate limiting** per R1 device
- **Security** (HMAC auth, prompt injection defense, output sanitization)

R1 apps connect to it via Cloudflare Tunnel (public domain, no port forwarding).

---

## Prerequisites

**Hardware:**
- a self-hosted workstation with an NVIDIA CUDA GPU (>=8GB VRAM recommended; more for large image models)
- 10Gbps network connection (for real-time responsiveness)
- PostgreSQL installed (for device registry, audit logs)

**Software:**
- Python 3.10+
- pip
- PostgreSQL 13+
- cloudflared (Cloudflare Tunnel client)
- Git

---

## Step 1: Clone and Install Dependencies

```bash
cd /path/to/rabbit-r1-skillz/backend
pip install -r requirements.txt
```

**requirements.txt includes:**
- fastapi
- uvicorn
- pydantic
- psycopg2-binary (PostgreSQL driver)
- pyhcmac (for HMAC signing)
- cryptography (WebCrypto compatibility)

---

## Step 2: PostgreSQL Setup

### Create the device registry database

```bash
sudo -u postgres psql
```

```sql
CREATE DATABASE r1_backend;
\c r1_backend

CREATE TABLE device_registry (
  device_id TEXT PRIMARY KEY,
  device_secret TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ,
  user_id TEXT,
  notes TEXT
);

CREATE TABLE request_audit (
  id SERIAL PRIMARY KEY,
  device_id TEXT NOT NULL,
  method TEXT,
  endpoint TEXT,
  status_code INT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT,
  FOREIGN KEY (device_id) REFERENCES device_registry(device_id) ON DELETE CASCADE
);

CREATE TABLE rate_limit_buckets (
  device_id TEXT PRIMARY KEY,
  llm_tokens INT DEFAULT 50,
  image_quota INT DEFAULT 5,
  video_quota INT DEFAULT 2,
  audio_quota INT DEFAULT 10,
  last_reset TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (device_id) REFERENCES device_registry(device_id) ON DELETE CASCADE
);

CREATE INDEX idx_audit_device ON request_audit(device_id);
CREATE INDEX idx_audit_timestamp ON request_audit(timestamp);
```

### Test connection

```bash
psql -h localhost -U postgres -d r1_backend -c "SELECT 1;"
```

---

## Step 3: Environment Setup

Copy and customize `.env.example`:

```bash
cp .env.example .env
nano .env
```

**Key variables:**

```env
# PostgreSQL
DATABASE_URL=postgresql://postgres:PASSWORD@localhost:5432/r1_backend

# Cloudflare Tunnel
CLOUDFLARE_TUNNEL_TOKEN=<your-tunnel-token-from-dashboard>

# API Keys (for external LLM fallback, optional)
OPENAI_API_KEY=<optional>
ANTHROPIC_API_KEY=<optional>

# Local model endpoints
VLLM_ENDPOINT=http://127.0.0.1:8000
OLLAMA_ENDPOINT=http://127.0.0.1:11434
COMFYUI_ENDPOINT=http://127.0.0.1:8188

# Security
ALLOWED_IPS=<cloudflare-ips>  # Auto-populated by middleware
RATE_LIMIT_ENABLED=true
PROMPT_INJECTION_DEFENSE=true
```

---

## Step 4: Start Supporting Services

### Start vLLM (for LLM inference)

```bash
python -m vllm.entrypoints.openai.api_server \
  --model meta-llama/Llama-2-70b-hf \
  --dtype float16 \
  --gpu-memory-utilization 0.9 \
  --tensor-parallel-size 4 \
  --port 8000 &
```

Or use Ollama or LM Studio if preferred.

### Start ComfyUI (for image/video generation)

```bash
cd /path/to/ComfyUI
python main.py --listen 127.0.0.1 --port 8188 &
```

### Verify endpoints are live

```bash
curl http://127.0.0.1:8000/v1/models
curl http://127.0.0.1:8188/api/
curl http://127.0.0.1:11434/api/tags
```

---

## Step 5: Start the Backend

### Development (local only, for testing)

```bash
cd /path/to/backend
python -m uvicorn main:app --host 127.0.0.1 --port 7001 --reload
```

### Production (with Cloudflare Tunnel)

First, set up the tunnel in Cloudflare dashboard:
1. Go to cloudflare.com → Zero Trust → Tunnels
2. Create a new tunnel (name: `r1-backend`)
3. Copy the tunnel token and add to `.env`
4. Configure DNS routing to `backend.yourdomain.com` → `127.0.0.1:7001`

Then start with gunicorn (for production stability):

```bash
pip install gunicorn
gunicorn -w 1 -b 127.0.0.1:7001 main:app --timeout 120 &  # IMPORTANT: Do not increase. Rate-limiter, replay cache, and job queue are in-memory.
```

Start the Cloudflare Tunnel:

```bash
cloudflared tunnel run r1-backend
```

---

## Step 6: Register Your First R1 Device

### Get your R1's device ID

On the R1, open any creation and check the console:
```javascript
console.log(R1.deviceId) // outputs: r1_<hash>
```

### Register via HTTP POST

```bash
curl -X POST http://127.0.0.1:7001/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "r1_abc123def456",
    "device_secret": "your-secret-here",
    "user_id": "your-name",
    "notes": "Personal R1"
  }'
```

Response:
```json
{
  "status": "registered",
  "device_id": "r1_abc123def456",
  "secret_confirmed": true
}
```

### OR via automatic registration (preferred)

Modify the registration endpoint to auto-generate a secret:

```javascript
// In your R1 app
const resp = await fetch('https://backend.yourdomain.com/api/register-auto', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ device_id: R1.deviceId })
});
const data = await resp.json();
localStorage.setItem('backend_secret', data.device_secret);
```

---

## Step 7: Wire into Your First App

Edit `pitch-to-deck` (or any app) to use the backend:

```javascript
// Load the backend client
<script src="../../shared/r1-backend-client.js"></script>

// In your app code
const client = new R1BackendClient({
  backend: 'https://backend.yourdomain.com',
  deviceSecret: localStorage.getItem('backend_secret')
});

// Use it
const result = await client.llm({
  prompt: 'Write a 10-slide outline for: ' + userPitch,
  maxTokens: 1024
});
```

---

## Step 8: Test the Pipeline

### Test LLM endpoint

```bash
curl -X POST https://backend.yourdomain.com/api/llm \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Hello, world!",
    "max_tokens": 100
  }' \
  -H "Authorization: Bearer <device-secret>"
```

### Test image generation

```bash
curl -X POST https://backend.yourdomain.com/api/image \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A serene landscape at sunset",
    "size": 1024
  }' \
  -H "Authorization: Bearer <device-secret>"
```

### Monitor audit logs

```bash
psql -d r1_backend -c "SELECT * FROM request_audit ORDER BY timestamp DESC LIMIT 10;"
```

---

## Security Checklist

- [ ] PostgreSQL credentials in `.env`, not in code
- [ ] Cloudflare WAF rules enabled (check `cloudflare/waf-rules.json`)
- [ ] HMAC signing enabled in `auth.py`
- [ ] Rate limits configured in `rate_limit.py`
- [ ] Prompt injection defense enabled in `safe_prompt.py`
- [ ] All secrets (API keys, tunnel tokens) rotated before production
- [ ] Cloudflare Tunnel is the ONLY public endpoint (no direct port 7001 exposure)
- [ ] HTTPS enforced (Cloudflare handles TLS)
- [ ] Audit logs monitored for suspicious activity

---

## Troubleshooting

### Backend won't start
```bash
# Check Python version
python --version  # should be 3.10+

# Check port 7001 is free
lsof -i :7001

# Check PostgreSQL connection
psql -h localhost -U postgres -d r1_backend
```

### ComfyUI not responding
```bash
# Restart ComfyUI
pkill -f "python main.py"
cd /path/to/ComfyUI && python main.py --listen 127.0.0.1 --port 8188 &

# Check memory/GPU
nvidia-smi
```

### Cloudflare Tunnel not connecting
```bash
# Verify token is correct
echo $CLOUDFLARE_TUNNEL_TOKEN

# Test tunnel locally
cloudflared tunnel --url http://127.0.0.1:7001

# Check DNS routing in Cloudflare dashboard
```

### Rate limits too strict
Edit `rate_limit.py` and adjust `RATE_LIMITS` dict:
```python
RATE_LIMITS = {
    'llm': (100, 'per_hour'),      # was 50
    'image': (10, 'per_day'),      # was 5
    'video': (5, 'per_day'),       # was 2
    'audio': (20, 'per_day'),      # was 10
}
```

---

## Monitoring & Maintenance

### Daily health check

```bash
#!/bin/bash
curl -s https://backend.yourdomain.com/api/health || echo "Backend offline!"
psql -d r1_backend -c "SELECT COUNT(*) as requests FROM request_audit WHERE timestamp > NOW() - INTERVAL '24 hours';" || echo "Database offline!"
```

### Weekly audit review

```bash
psql -d r1_backend << EOF
SELECT device_id, COUNT(*) as requests, 
       COUNT(CASE WHEN status_code >= 400 THEN 1 END) as errors
FROM request_audit
WHERE timestamp > NOW() - INTERVAL '7 days'
GROUP BY device_id
ORDER BY requests DESC;
EOF
```

### Model updates (monthly)

```bash
# Update vLLM model
python -m vllm.entrypoints.openai.api_server --model <new-model> ...

# Rebuild ComfyUI workflows
cd /path/to/ComfyUI && git pull
```

---

## Next Steps

1. **Wire r1-backend-client.js into pitch-to-deck** — test end-to-end with a real R1
2. **Add audio/music routes** — routes/audio.py for ACE-Step, MusicGen
3. **Add stats collection** — log successful requests per app/device for analytics
4. **Set up alerts** — Cloudflare + Slack for backend errors
5. **Load testing** — simulate 100 concurrent R1 devices, measure latency

---

## Files in This Directory

| File | Purpose |
|------|---------|
| `main.py` | FastAPI entry point, Cloudflare IP validation, registration |
| `auth.py` | HMAC-SHA256 per-request auth + device registry |
| `rate_limit.py` | Token bucket rate limiter per device |
| `queue_mgr.py` | Async job queue (LLM, image, video tasks) |
| `safe_prompt.py` | Prompt injection defense + output sanitization |
| `middleware/audit.py` | Request audit logging to PostgreSQL |
| `routes/llm.py` | LLM inference endpoint (vLLM, Ollama, OpenAI) |
| `routes/image.py` | Image generation via ComfyUI |
| `routes/tasks.py` | Job status polling |
| `cloudflare/waf-rules.json` | Custom WAF rules (rate limiting, body size) |
| `cloudflare/config.yml` | Tunnel configuration template |
| `.env.example` | Environment variables template |
| `requirements.txt` | Python dependencies |

---

**Questions?** Check the security logs in PostgreSQL or review the request audit trail.
