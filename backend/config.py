import os
from pathlib import Path
from dotenv import load_dotenv

# Muat variabel dari file .env lokal (jika ada) untuk environment development
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Konfigurasi aplikasi berbasis Environment Variables (Twelve-Factor III: Config)."""

    APP_NAME: str = os.getenv("APP_NAME", "CafeFlow API")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    APP_HOST: str = os.getenv("APP_HOST", "0.0.0.0")
    APP_PORT: int = int(os.getenv("APP_PORT", "8000"))

    _raw_origins: str = os.getenv("CORS_ORIGINS", "*")
    CORS_ORIGINS: list[str] = [
        origin.strip() for origin in _raw_origins.split(",") if origin.strip()
    ]


settings = Settings()
