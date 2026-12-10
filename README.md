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


