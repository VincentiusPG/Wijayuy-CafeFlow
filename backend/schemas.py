import re
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator

MenuCategory = Literal["Kopi", "Non-Kopi", "Makanan"]
OrderStatus = Literal["Pending", "Done", "Cancelled"]

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# ==========================================
# Menu Schemas
# ==========================================
class MenuBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Nama item menu")
    category: MenuCategory = Field(..., description="Kategori: Kopi, Non-Kopi, atau Makanan")
    price: int = Field(..., ge=0, description="Harga dalam Rupiah")
    stock: int = Field(..., ge=0, description="Jumlah stok tersedia")

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Nama menu tidak boleh kosong.")
        return cleaned


class MenuCreate(MenuBase):
    pass


class MenuUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    category: Optional[MenuCategory] = None
    price: Optional[int] = Field(None, ge=0)
    stock: Optional[int] = Field(None, ge=0)

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Nama menu tidak boleh kosong.")
        return cleaned


class MenuOut(MenuBase):
    id: int


# ==========================================
# Customer Schemas
# ==========================================
class CustomerBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Nama lengkap pelanggan")
    phone: str = Field(..., min_length=6, max_length=25, description="Nomor telepon/WhatsApp")
    email: str = Field(..., min_length=5, max_length=120, description="Alamat email pelanggan")

    @field_validator("name", "phone")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field tidak boleh kosong.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Format email tidak valid.")
        return cleaned


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    phone: Optional[str] = Field(None, min_length=6, max_length=25)
    email: Optional[str] = Field(None, min_length=5, max_length=120)

    @field_validator("name", "phone")
    @classmethod
    def strip_non_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field tidak boleh kosong.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Format email tidak valid.")
        return cleaned


class CustomerOut(CustomerBase):
    id: int


# ==========================================
# Order Schemas
# ==========================================
class OrderItemInput(BaseModel):
    menu_id: int = Field(..., ge=1)
    quantity: int = Field(..., ge=1, description="Jumlah minimal 1")


class OrderCreate(BaseModel):
    customer_id: int = Field(..., ge=1)
    items: list[OrderItemInput] = Field(..., min_length=1, description="Daftar item pesanan")


class OrderUpdate(BaseModel):
    status: OrderStatus


class OrderItemOut(BaseModel):
    menu_id: int
    menu_name: str
    quantity: int
    price: int
    subtotal: int


class OrderOut(BaseModel):
    id: int
    customer_id: int
    items: list[OrderItemOut]
    total_price: int
    status: OrderStatus
    created_at: str


class CustomerOrderHistoryOut(BaseModel):
    customer: CustomerOut
    total_orders: int
    total_spent: int
    orders: list[OrderOut]
