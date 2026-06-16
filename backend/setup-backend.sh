#!/bin/bash
# Automated Self-Hosted Backend setup script
# Run on your self-hosted workstation to bootstrap the backend

set -e  # Exit on error

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  R1 Backend Setup                    (June 2026)    ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# ─────────────────────────────────────────────────────────────────
# 1. Check prerequisites
# ─────────────────────────────────────────────────────────────────

echo "🔍 Checking prerequisites..."

check_cmd() {
    if ! command -v "$1" &> /dev/null; then
        echo "❌ $1 not found. Please install it first."
        exit 1
    fi
    echo "  ✓ $1"
}

check_cmd "python3"
check_cmd "pip"
check_cmd "psql"
check_cmd "sudo"

PYTHON_VERSION=$(python3 --version | cut -d' ' -f2)
echo "  ✓ Python $PYTHON_VERSION"

echo ""

# ─────────────────────────────────────────────────────────────────
# 2. Install Python dependencies
# ─────────────────────────────────────────────────────────────────

echo "📦 Installing Python dependencies..."
pip install -r requirements.txt --quiet
echo "  ✓ Dependencies installed"
echo ""

# ─────────────────────────────────────────────────────────────────
# 3. Set up PostgreSQL database
# ─────────────────────────────────────────────────────────────────

echo "🗄️  Setting up PostgreSQL..."

read -p "PostgreSQL password for 'postgres' user: " -s DB_PASSWORD
echo ""

# Create database and tables
sudo -u postgres psql << EOF
CREATE DATABASE IF NOT EXISTS r1_backend;

\c r1_backend

CREATE TABLE IF NOT EXISTS device_registry (
  device_id TEXT PRIMARY KEY,
  device_secret TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ,
  user_id TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS request_audit (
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

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  device_id TEXT PRIMARY KEY,
  llm_tokens INT DEFAULT 50,
  image_quota INT DEFAULT 5,
  video_quota INT DEFAULT 2,
  audio_quota INT DEFAULT 10,
  last_reset TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (device_id) REFERENCES device_registry(device_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_audit_device ON request_audit(device_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON request_audit(timestamp);
EOF

echo "  ✓ Database created"
echo "  ✓ Tables created with indices"
echo ""

# ─────────────────────────────────────────────────────────────────
# 4. Create .env file
# ─────────────────────────────────────────────────────────────────

echo "⚙️  Configuring environment..."

if [ -f .env ]; then
    read -p ".env already exists. Overwrite? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "  ℹ Keeping existing .env"
    else
        cp .env.example .env
        echo "  ✓ .env created from .env.example"
    fi
else
    cp .env.example .env
    echo "  ✓ .env created from .env.example"
fi

# Prompt for configuration
echo ""
echo "Now configure .env with your settings:"
echo "  - DATABASE_URL (PostgreSQL connection string)"
echo "  - CLOUDFLARE_TUNNEL_TOKEN (from Zero Trust dashboard)"
echo "  - VLLM_ENDPOINT, COMFYUI_ENDPOINT (local model endpoints)"
echo ""
read -p "Press Enter when .env is configured..."

echo ""

# ─────────────────────────────────────────────────────────────────
# 5. Test PostgreSQL connection
# ─────────────────────────────────────────────────────────────────

echo "🔗 Testing database connection..."
if psql -h localhost -U postgres -d r1_backend -c "SELECT 1;" &> /dev/null; then
    echo "  ✓ PostgreSQL connection OK"
else
    echo "  ⚠ Could not connect to PostgreSQL. Update DATABASE_URL in .env"
fi

echo ""

# ─────────────────────────────────────────────────────────────────
# 6. Display startup instructions
# ─────────────────────────────────────────────────────────────────

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo ""
echo "1️⃣  Start supporting services (in separate terminals):"
echo ""
echo "   vLLM:"
echo "   python -m vllm.entrypoints.openai.api_server \\"
echo "     --model meta-llama/Llama-2-70b-hf \\"
echo "     --dtype float16 --gpu-memory-utilization 0.9 \\"
echo "     --tensor-parallel-size 4 --port 8000"
echo ""
echo "   ComfyUI:"
echo "   cd /path/to/ComfyUI && python main.py --listen 127.0.0.1 --port 8188"
echo ""
echo "2️⃣  Start the backend:"
echo ""
echo "   python -m uvicorn main:app --host 127.0.0.1 --port 7001"
echo ""
echo "3️⃣  In another terminal, start Cloudflare Tunnel:"
echo ""
echo "   cloudflared tunnel run r1-backend"
echo ""
echo "4️⃣  Register your R1 device:"
echo ""
echo "   curl -X POST http://127.0.0.1:7001/api/register-auto \\"
echo "     -H 'Content-Type: application/json' \\"
echo "     -d '{\"device_id\": \"r1_your_device_id\"}'"
echo ""
echo "📖 For detailed docs, see DEPLOYMENT.md"
echo ""
