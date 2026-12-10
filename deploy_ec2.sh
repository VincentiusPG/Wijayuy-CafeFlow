#!/usr/bin/env bash
# ==============================================================================
# CafeFlow - Script Bash Setup, Deployment & Health Check untuk AWS EC2 Ubuntu
# Tugas 11 - CAK3EAB3 Komputasi Awan dan Terdistribusi
# ==============================================================================

set -e

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$APP_DIR/backend"
FRONTEND_DIR="$APP_DIR/frontend"
BACKEND_PORT=8000
FRONTEND_PORT=3000

echo "=========================================="
echo "  CafeFlow EC2 Deployment & Check Script  "
echo "=========================================="
echo "Hostname      : $(hostname)"
echo "OS Info       : $(grep PRETTY_NAME /etc/os-release | cut -d= -f2 | tr -d '\"')"
echo "Kernel        : $(uname -r)"
echo "CPU Cores     : $(nproc)"
echo "Memory        : $(free -h | awk '/^Mem:/ {print $2 " total, " $4 " free"}')"
echo "Disk Storage  :"
df -h / | awk 'NR==1 || NR==2 {print "  " $0}'
echo ""

echo "[1/5] Memeriksa Python3, python3-venv, pip, dan curl..."
if ! python3 -m ensurepip --version >/dev/null 2>&1 || ! command -v curl >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y python3 python3-venv python3-pip curl
fi
python3 --version

echo "[2/5] Menyiapkan Virtual Environment & Dependencies Backend..."
cd "$BACKEND_DIR"
if [ ! -f "venv/bin/activate" ]; then
  rm -rf venv
  python3 -m venv venv
fi
source venv/bin/activate
pip install --upgrade pip -q
pip install --prefer-binary -r requirements.txt -q

echo "[3/5] Menghentikan proses lama (jika ada) & menjalankan Backend FastAPI..."
pkill -f "uvicorn main:app" >/dev/null 2>&1 || true
nohup "$BACKEND_DIR/venv/bin/uvicorn" main:app --host 0.0.0.0 --port "$BACKEND_PORT" > "$APP_DIR/backend.log" 2>&1 &
sleep 3

echo "[4/5] Menjalankan Frontend HTTP Server (Port $FRONTEND_PORT)..."
pkill -f "http.server $FRONTEND_PORT" >/dev/null 2>&1 || true
cd "$FRONTEND_DIR"
nohup python3 -m http.server "$FRONTEND_PORT" --bind 0.0.0.0 > "$APP_DIR/frontend.log" 2>&1 &
sleep 2

echo "[5/5] Verifikasi Health Check & Endpoint API..."
HEALTH_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" "http://localhost:${BACKEND_PORT}/health")
echo "Response /health:"
echo "$HEALTH_RESPONSE"

echo ""
echo "Jumlah Menu Awal (/api/menus):"
curl -s "http://localhost:${BACKEND_PORT}/api/menus" | python3 -c "import sys, json; data=json.load(sys.stdin); print(f'Total menu tersedia: {len(data)} item')"

echo ""
echo "=========================================="
echo " CafeFlow berhasil dijalankan di EC2!"
echo " - Frontend : http://<EC2_PUBLIC_IP>:${FRONTEND_PORT}"
echo " - Backend  : http://<EC2_PUBLIC_IP>:${BACKEND_PORT}"
echo " - Health   : http://<EC2_PUBLIC_IP>:${BACKEND_PORT}/health"
echo " - API Docs : http://<EC2_PUBLIC_IP>:${BACKEND_PORT}/docs"
echo "=========================================="
