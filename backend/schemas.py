from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# --- Menu Item Schemas ---
class MenuItemBase(BaseModel):
    name: str
    price: float
    quantity: int

class MenuItemCreate(MenuItemBase):
    pass

class MenuItemResponse(MenuItemBase):
    id: int

    class Config:
        orm_mode = True
        from_attributes = True


# --- Active Order Schemas ---
class OrderItemRequest(BaseModel):
    menu_item_id: int
    quantity: int

class OrderPlaceRequest(BaseModel):
    table_number: int
    items: List[OrderItemRequest]

class ActiveOrderItemResponse(BaseModel):
    id: int
    menu_item_id: int
    item_name: str
    price: float
    quantity: int

    class Config:
        orm_mode = True
        from_attributes = True


# --- Table Status Schemas ---
class TableStatusResponse(BaseModel):
    table_number: int
    is_occupied: bool
    orders: List[ActiveOrderItemResponse]


# --- Bill Calculation Schemas ---
class BillItemResponse(BaseModel):
    name: str
    quantity: int
    price: float
    total_price: float

class BillResponse(BaseModel):
    table_number: int
    items: List[BillItemResponse]
    subtotal: float
    tax: float
    discount: float
    grand_total: float
    guests: Optional[int] = None
    amount_per_person: Optional[float] = None


# --- Order History Schemas ---
class OrderHistoryItemResponse(BaseModel):
    id: int
    item_name: str
    quantity: int
    price: float

    class Config:
        orm_mode = True
        from_attributes = True

class OrderHistoryResponse(BaseModel):
    id: int
    table_number: int
    total_amount: float
    timestamp: datetime
    items: List[OrderHistoryItemResponse]

    class Config:
        orm_mode = True
