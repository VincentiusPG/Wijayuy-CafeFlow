from threading import Lock
from typing import Any

# Lock untuk menjamin keamanan operasi in-memory saat ada request paralel
data_lock = Lock()

# ==========================================
# Hardcoded In-Memory Dummy Data (Tanpa Database)
# ==========================================
menus_db: list[dict[str, Any]] = [
    {"id": 1, "name": "Kopi Susu Gula Aren", "category": "Kopi", "price": 24000, "stock": 35},
    {"id": 2, "name": "Iced Americano", "category": "Kopi", "price": 20000, "stock": 40},
    {"id": 3, "name": "Caramel Macchiato", "category": "Kopi", "price": 32000, "stock": 22},
    {"id": 4, "name": "Cafe Latte", "category": "Kopi", "price": 28000, "stock": 25},
    {"id": 5, "name": "Matcha Latte", "category": "Non-Kopi", "price": 29000, "stock": 18},
    {"id": 6, "name": "Signature Chocolate", "category": "Non-Kopi", "price": 26000, "stock": 20},
    {"id": 7, "name": "Iced Lychee Tea", "category": "Non-Kopi", "price": 22000, "stock": 30},
    {"id": 8, "name": "Butter Croissant", "category": "Makanan", "price": 25000, "stock": 15},
    {"id": 9, "name": "Choco Banana Bread", "category": "Makanan", "price": 22000, "stock": 12},
    {"id": 10, "name": "Chicken Katsu Rice Bowl", "category": "Makanan", "price": 42000, "stock": 10},
]

customers_db: list[dict[str, Any]] = [
    {"id": 1, "name": "Andi Pratama", "phone": "0812-3456-7890", "email": "andi.pratama@example.com"},
    {"id": 2, "name": "Siti Rahmawati", "phone": "0813-9876-5432", "email": "siti.rahma@example.com"},
    {"id": 3, "name": "Budi Santoso", "phone": "0856-1122-3344", "email": "budi.santoso@example.com"},
    {"id": 4, "name": "Dewita Sari", "phone": "0878-5566-7788", "email": "dewita.sari@example.com"},
]

orders_db: list[dict[str, Any]] = [
    {
        "id": 1,
        "customer_id": 1,
        "items": [
            {
                "menu_id": 1,
                "menu_name": "Kopi Susu Gula Aren",
                "quantity": 2,
                "price": 24000,
                "subtotal": 48000,
            },
            {
                "menu_id": 8,
                "menu_name": "Butter Croissant",
                "quantity": 1,
                "price": 25000,
                "subtotal": 25000,
            },
        ],
        "total_price": 73000,
        "status": "Done",
        "created_at": "2026-12-10T02:15:00+00:00",
    },
    {
        "id": 2,
        "customer_id": 2,
        "items": [
            {
                "menu_id": 5,
                "menu_name": "Matcha Latte",
                "quantity": 1,
                "price": 29000,
                "subtotal": 29000,
            },
            {
                "menu_id": 10,
                "menu_name": "Chicken Katsu Rice Bowl",
                "quantity": 1,
                "price": 42000,
                "subtotal": 42000,
            },
        ],
        "total_price": 71000,
        "status": "Pending",
        "created_at": "2026-12-10T05:30:00+00:00",
    },
    {
        "id": 3,
        "customer_id": 3,
        "items": [
            {
                "menu_id": 2,
                "menu_name": "Iced Americano",
                "quantity": 3,
                "price": 20000,
                "subtotal": 60000,
            },
        ],
        "total_price": 60000,
        "status": "Done",
        "created_at": "2026-12-10T06:10:00+00:00",
    },
]

_next_ids = {
    "menu": max((m["id"] for m in menus_db), default=0) + 1,
    "customer": max((c["id"] for c in customers_db), default=0) + 1,
    "order": max((o["id"] for o in orders_db), default=0) + 1,
}


def get_next_id(entity: str) -> int:
    """Mengambil ID unik berikutnya secara inkremental untuk entitas tertentu."""
    current = _next_ids[entity]
    _next_ids[entity] += 1
    return current


def find_by_id(collection: list[dict[str, Any]], item_id: int) -> dict[str, Any] | None:
    """Mencari item dalam list dictionary berdasarkan field 'id'."""
    return next((item for item in collection if item["id"] == item_id), None)
