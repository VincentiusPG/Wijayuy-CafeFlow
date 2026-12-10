from datetime import datetime, timezone
import socket
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from data import (
    customers_db,
    data_lock,
    find_by_id,
    get_next_id,
    menus_db,
    orders_db,
)
from schemas import (
    CustomerCreate,
    CustomerOrderHistoryOut,
    CustomerOut,
    CustomerUpdate,
    MenuCategory,
    MenuCreate,
    MenuOut,
    MenuUpdate,
    OrderCreate,
    OrderOut,
    OrderStatus,
    OrderUpdate,
)

app = FastAPI(
    title=settings.APP_NAME,
    description="REST API Sistem Manajemen Pemesanan Kafe (In-Memory, Siap Cloud & Twelve-Factor Config)",
    version="1.0.0",
)

# Aktifkan CORS berdasarkan environment variable CORS_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# Root & Health Check Endpoints
# ==========================================
@app.get("/", tags=["System"])
def root():
    return {
        "message": f"Selamat datang di {settings.APP_NAME}",
        "environment": settings.APP_ENV,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", status_code=status.HTTP_200_OK, tags=["System"])
def health_check():
    """Endpoint Health Check untuk AWS Load Balancer / EC2 monitoring."""
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "hostname": socket.gethostname(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ==========================================
# CRUD Menu (/api/menus)
# ==========================================
@app.get("/api/menus", response_model=list[MenuOut], tags=["Menus"])
def list_menus(
    category: Optional[MenuCategory] = Query(None, description="Filter berdasarkan kategori"),
    search: Optional[str] = Query(None, description="Cari berdasarkan nama menu"),
):
    with data_lock:
        results = list(menus_db)
        if category:
            results = [m for m in results if m["category"] == category]
        if search:
            keyword = search.strip().lower()
            results = [m for m in results if keyword in m["name"].lower()]
        return results


@app.get("/api/menus/{menu_id}", response_model=MenuOut, tags=["Menus"])
def get_menu(menu_id: int):
    with data_lock:
        menu = find_by_id(menus_db, menu_id)
        if not menu:
            raise HTTPException(status_code=404, detail=f"Menu dengan ID {menu_id} tidak ditemukan.")
        return menu


@app.post("/api/menus", response_model=MenuOut, status_code=status.HTTP_201_CREATED, tags=["Menus"])
def create_menu(payload: MenuCreate):
    with data_lock:
        new_menu = {
            "id": get_next_id("menu"),
            "name": payload.name,
            "category": payload.category,
            "price": payload.price,
            "stock": payload.stock,
        }
        menus_db.append(new_menu)
        return new_menu


@app.put("/api/menus/{menu_id}", response_model=MenuOut, tags=["Menus"])
def update_menu(menu_id: int, payload: MenuUpdate):
    with data_lock:
        menu = find_by_id(menus_db, menu_id)
        if not menu:
            raise HTTPException(status_code=404, detail=f"Menu dengan ID {menu_id} tidak ditemukan.")

        updates = payload.model_dump(exclude_unset=True)
        menu.update(updates)
        return menu


@app.delete("/api/menus/{menu_id}", tags=["Menus"])
def delete_menu(menu_id: int):
    with data_lock:
        menu = find_by_id(menus_db, menu_id)
        if not menu:
            raise HTTPException(status_code=404, detail=f"Menu dengan ID {menu_id} tidak ditemukan.")
        menus_db.remove(menu)
        return {"message": f"Menu '{menu['name']}' berhasil dihapus.", "deleted_id": menu_id}


# ==========================================
# CRUD Customer (/api/customers)
# ==========================================
@app.get("/api/customers", response_model=list[CustomerOut], tags=["Customers"])
def list_customers(search: Optional[str] = Query(None, description="Cari pelanggan berdasarkan nama/email/telepon")):
    with data_lock:
        results = list(customers_db)
        if search:
            keyword = search.strip().lower()
            results = [
                c
                for c in results
                if keyword in c["name"].lower()
                or keyword in c["email"].lower()
                or keyword in c["phone"].lower()
            ]
        return results


@app.get("/api/customers/{customer_id}", response_model=CustomerOut, tags=["Customers"])
def get_customer(customer_id: int):
    with data_lock:
        customer = find_by_id(customers_db, customer_id)
        if not customer:
            raise HTTPException(status_code=404, detail=f"Pelanggan dengan ID {customer_id} tidak ditemukan.")
        return customer


@app.post("/api/customers", response_model=CustomerOut, status_code=status.HTTP_201_CREATED, tags=["Customers"])
def create_customer(payload: CustomerCreate):
    with data_lock:
        if any(c["email"].lower() == payload.email.lower() for c in customers_db):
            raise HTTPException(status_code=400, detail=f"Email '{payload.email}' sudah terdaftar.")

        new_customer = {
            "id": get_next_id("customer"),
            "name": payload.name,
            "phone": payload.phone,
            "email": payload.email,
        }
        customers_db.append(new_customer)
        return new_customer


@app.put("/api/customers/{customer_id}", response_model=CustomerOut, tags=["Customers"])
def update_customer(customer_id: int, payload: CustomerUpdate):
    with data_lock:
        customer = find_by_id(customers_db, customer_id)
        if not customer:
            raise HTTPException(status_code=404, detail=f"Pelanggan dengan ID {customer_id} tidak ditemukan.")

        updates = payload.model_dump(exclude_unset=True)
        if "email" in updates:
            if any(
                c["id"] != customer_id and c["email"].lower() == updates["email"].lower()
                for c in customers_db
            ):
                raise HTTPException(
                    status_code=400,
                    detail=f"Email '{updates['email']}' sudah digunakan pelanggan lain.",
                )

        customer.update(updates)
        return customer


@app.delete("/api/customers/{customer_id}", tags=["Customers"])
def delete_customer(customer_id: int):
    with data_lock:
        customer = find_by_id(customers_db, customer_id)
        if not customer:
            raise HTTPException(status_code=404, detail=f"Pelanggan dengan ID {customer_id} tidak ditemukan.")
        customers_db.remove(customer)
        return {"message": f"Pelanggan '{customer['name']}' berhasil dihapus.", "deleted_id": customer_id}


# ==========================================
# Multi-Entitas: Riwayat Pesanan Pelanggan
# ==========================================
@app.get(
    "/api/customers/{customer_id}/orders",
    response_model=CustomerOrderHistoryOut,
    tags=["Customers", "Orders"],
)
def get_customer_orders(customer_id: int):
    """Mengembalikan detail pelanggan beserta seluruh pesanan dan detail menu yang pernah dibeli."""
    with data_lock:
        customer = find_by_id(customers_db, customer_id)
        if not customer:
            raise HTTPException(status_code=404, detail=f"Pelanggan dengan ID {customer_id} tidak ditemukan.")

        customer_orders = sorted(
            (o for o in orders_db if o["customer_id"] == customer_id),
            key=lambda o: o["id"],
            reverse=True,
        )
        total_spent = sum(o["total_price"] for o in customer_orders if o["status"] != "Cancelled")

        return {
            "customer": customer,
            "total_orders": len(customer_orders),
            "total_spent": total_spent,
            "orders": customer_orders,
        }


# ==========================================
# CRUD Order & Checkout (/api/orders)
# ==========================================
@app.get("/api/orders", response_model=list[OrderOut], tags=["Orders"])
def list_orders(status_filter: Optional[OrderStatus] = Query(None, alias="status")):
    with data_lock:
        results = sorted(orders_db, key=lambda o: o["id"], reverse=True)
        if status_filter:
            results = [o for o in results if o["status"] == status_filter]
        return results


@app.get("/api/orders/{order_id}", response_model=OrderOut, tags=["Orders"])
def get_order(order_id: int):
    with data_lock:
        order = find_by_id(orders_db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail=f"Pesanan dengan ID {order_id} tidak ditemukan.")
        return order


@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED, tags=["Orders"])
def create_order(payload: OrderCreate):
    """
    Checkout / Buat Pesanan:
    1. Validasi keberadaan Customer dan semua Menu.
    2. Cek kecukupan stok sebelum melakukan pengurangan.
    3. Hitung subtotal & total_price otomatis dari harga Menu.
    4. Kurangi stok Menu secara atomik dan simpan Order baru.
    """
    with data_lock:
        customer = find_by_id(customers_db, payload.customer_id)
        if not customer:
            raise HTTPException(
                status_code=404,
                detail=f"Pelanggan dengan ID {payload.customer_id} tidak ditemukan.",
            )

        # Gabungkan kuantitas jika ada menu_id duplikat dalam payload
        aggregated_qty: dict[int, int] = {}
        for item in payload.items:
            aggregated_qty[item.menu_id] = aggregated_qty.get(item.menu_id, 0) + item.quantity

        # Validasi semua menu dan stok terlebih dahulu sebelum mutasi state
        validated_items: list[tuple[dict, int]] = []
        for menu_id, qty in aggregated_qty.items():
            menu = find_by_id(menus_db, menu_id)
            if not menu:
                raise HTTPException(
                    status_code=404,
                    detail=f"Menu dengan ID {menu_id} tidak ditemukan.",
                )
            if menu["stock"] < qty:
                raise HTTPException(
                    status_code=400,
                    detail=f"Stok tidak mencukupi untuk '{menu['name']}'. Tersedia: {menu['stock']}, diminta: {qty}.",
                )
            validated_items.append((menu, qty))

        # Kurangi stok dan susun item pesanan dengan harga dari entitas Menu
        order_items = []
        total_price = 0
        for menu, qty in validated_items:
            menu["stock"] -= qty
            subtotal = menu["price"] * qty
            total_price += subtotal
            order_items.append(
                {
                    "menu_id": menu["id"],
                    "menu_name": menu["name"],
                    "quantity": qty,
                    "price": menu["price"],
                    "subtotal": subtotal,
                }
            )

        new_order = {
            "id": get_next_id("order"),
            "customer_id": customer["id"],
            "items": order_items,
            "total_price": total_price,
            "status": "Pending",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        orders_db.append(new_order)
        return new_order


@app.put("/api/orders/{order_id}", response_model=OrderOut, tags=["Orders"])
def update_order(order_id: int, payload: OrderUpdate):
    """Mengubah status pesanan (Pending / Done / Cancelled) dengan sinkronisasi stok."""
    with data_lock:
        order = find_by_id(orders_db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail=f"Pesanan dengan ID {order_id} tidak ditemukan.")

        old_status = order["status"]
        new_status = payload.status

        # Jika pesanan dibatalkan dari Pending/Done, kembalikan stok menu yang masih ada
        if old_status != "Cancelled" and new_status == "Cancelled":
            for item in order["items"]:
                menu = find_by_id(menus_db, item["menu_id"])
                if menu:
                    menu["stock"] += item["quantity"]

        # Jika pesanan yang sebelumnya Cancelled diaktifkan kembali, cek & kurangi stok lagi
        elif old_status == "Cancelled" and new_status != "Cancelled":
            menus_to_deduct: list[tuple[dict, int]] = []
            for item in order["items"]:
                menu = find_by_id(menus_db, item["menu_id"])
                if not menu:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Menu '{item['menu_name']}' sudah dihapus sehingga pesanan tidak dapat diaktifkan kembali.",
                    )
                if menu["stock"] < item["quantity"]:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Stok '{menu['name']}' tidak cukup untuk mengaktifkan pesanan kembali.",
                    )
                menus_to_deduct.append((menu, item["quantity"]))
            for menu, qty in menus_to_deduct:
                menu["stock"] -= qty

        order["status"] = new_status
        return order


@app.delete("/api/orders/{order_id}", tags=["Orders"])
def delete_order(order_id: int):
    with data_lock:
        order = find_by_id(orders_db, order_id)
        if not order:
            raise HTTPException(status_code=404, detail=f"Pesanan dengan ID {order_id} tidak ditemukan.")

        # Kembalikan stok jika pesanan yang dihapus masih berstatus Pending
        if order["status"] == "Pending":
            for item in order["items"]:
                menu = find_by_id(menus_db, item["menu_id"])
                if menu:
                    menu["stock"] += item["quantity"]

        orders_db.remove(order)
        return {"message": f"Pesanan #{order_id} berhasil dihapus.", "deleted_id": order_id}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host=settings.APP_HOST, port=settings.APP_PORT, reload=(settings.APP_ENV == "development"))
