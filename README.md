# CafeFlow — Sistem Manajemen Pemesanan Kafe

Aplikasi web full-stack terpisah (Frontend & Backend) untuk manajemen pemesanan kafe menggunakan penyimpanan **in-memory** (tanpa database) dan siap di-deploy ke **AWS EC2**.

## Tech Stack
- **Backend:** Python FastAPI + Uvicorn + Pydantic (In-Memory Dictionary/List)
- **Frontend:** HTML5 + Tailwind CSS (CDN) + Vanilla JavaScript

## Struktur Folder
```text
cafeflow/
├── backend/
│   ├── main.py            # FastAPI app, CORS, CRUD endpoints, Checkout, Health Check
│   ├── data.py            # Hardcoded in-memory data & thread-safe helper
│   ├── schemas.py         # Pydantic request/response schemas
│   └── requirements.txt   # Dependencies Python
├── frontend/
│   ├── index.html         # UI 4 tab + modals (POS, Menu, Pelanggan, Pesanan)
│   ├── config.js          # Konfigurasi tunggal API_BASE_URL
│   └── app.js             # Logika frontend & integrasi REST API
└── README.md
```

## Menjalankan di Lokal
### 1. Jalankan Backend (Port 8000)
```bash
cd backend
python -m venv venv
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
API docs tersedia di: `http://localhost:8000/docs`

### 2. Jalankan Frontend (Port 3000)
Buka terminal baru:
```bash
cd frontend
python -m http.server 3000
```
Akses aplikasi di browser: `http://localhost:3000`

## Deployment di Ubuntu AWS EC2
1. Buka **AWS EC2 Security Group** Inbound Rules:
   - SSH (`22`) -> My IP
   - Custom TCP (`8000`) -> `0.0.0.0/0` (Backend FastAPI)
   - HTTP (`80`) atau Custom TCP (`3000`) -> `0.0.0.0/0` (Frontend)
2. Update `frontend/config.js` agar `API_BASE_URL` mengarah ke Public IP EC2:
   ```javascript
   const API_BASE_URL = "http://<EC2_PUBLIC_IP>:8000";
   ```
3. Install Python & jalankan backend di Ubuntu EC2 (menggunakan `nohup` atau `systemd`), lalu sajikan folder `frontend/` via Nginx (port 80) atau `python3 -m http.server 3000`.
