from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional

from database import engine, get_db, Base
from models import MenuItem, ActiveOrder, OrderHistory, OrderHistoryItem
from schemas import (
    MenuItemResponse,
    TableStatusResponse,
    OrderPlaceRequest,
    BillResponse,
    BillItemResponse,
    OrderHistoryResponse,
    ActiveOrderItemResponse
)
from seed import seed_db

app = FastAPI(title="Restaurant Order Management API")

# Setup CORS so the React Native frontend can communicate with our API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Automatically seed the database on startup
@app.on_event("startup")
def startup_event():
    Base.metadata.create_all(bind=engine)
    seed_db()


# --- Menu Endpoints ---

@app.get("/api/menu", response_model=List[MenuItemResponse])
def get_menu(db: Session = Depends(get_db)):
    """Retrieve all menu items and their stock status (equivalent to displayMenu)"""
    return db.query(MenuItem).all()


@app.get("/api/menu/search", response_model=List[MenuItemResponse])
def search_menu(
    query: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    db: Session = Depends(get_db)
):
    """Search menu items by keyword and/or price range (equivalent to searchMenu)"""
    q = db.query(MenuItem)
    if query:
        # Case-insensitive search using SQLAlchemy ilike
        q = q.filter(MenuItem.name.ilike(f"%{query}%"))
    if min_price is not None:
        q = q.filter(MenuItem.price >= min_price)
    if max_price is not None:
        q = q.filter(MenuItem.price <= max_price)
    return q.all()


# --- Table & Order Endpoints ---

@app.get("/api/tables", response_model=List[TableStatusResponse])
def get_tables(db: Session = Depends(get_db)):
    """Get status (occupied vs. vacant) and active orders of all 10 tables"""
    response = []
    # Loop through tables 1 to 10
    for table_no in range(1, 11):
        # Fetch active orders for this table
        active_orders = db.query(ActiveOrder).filter(ActiveOrder.table_number == table_no).all()
        is_occupied = len(active_orders) > 0
        
        orders_list = []
        for order in active_orders:
            orders_list.append(
                ActiveOrderItemResponse(
                    id=order.id,
                    menu_item_id=order.menu_item_id,
                    item_name=order.menu_item.name,
                    price=order.menu_item.price,
                    quantity=order.quantity
                )
            )
        
        response.append(
            TableStatusResponse(
                table_number=table_no,
                is_occupied=is_occupied,
                orders=orders_list
            )
        )
    return response


@app.post("/api/orders")
def place_or_modify_order(request: OrderPlaceRequest, db: Session = Depends(get_db)):
    """
    Places or modifies orders for a table (equivalent to takeOrder and modifyOrder).
    Deducts items from stock inventory. Setting quantity to 0 removes the item from the order.
    """
    if request.table_number < 1 or request.table_number > 10:
        raise HTTPException(status_code=400, detail="Invalid table number. Must be between 1 and 10.")

    # Process each order item in the request
    for item in request.items:
        if item.quantity < 0:
            raise HTTPException(status_code=400, detail="Quantity cannot be negative.")
        # Fetch the menu item to check price and stock
        menu_item = db.query(MenuItem).filter(MenuItem.id == item.menu_item_id).first()
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Menu item ID {item.menu_item_id} not found.")

        # Find existing order for this item at this table
        existing_order = db.query(ActiveOrder).filter(
            ActiveOrder.table_number == request.table_number,
            ActiveOrder.menu_item_id == item.menu_item_id
        ).first()

        old_qty = existing_order.quantity if existing_order else 0
        new_qty = item.quantity
        diff = new_qty - old_qty  # Positive means ordering more, negative means reducing/removing

        if diff > 0:
            # Check if stock is sufficient
            if menu_item.quantity < diff:
                raise HTTPException(
                    status_code=400,
                    detail=f"Not enough stock for {menu_item.name}. Available: {menu_item.quantity}, Requested: {diff}"
                )
            # Deduct stock
            menu_item.quantity -= diff
        elif diff < 0:
            # Restore stock (absolute value of diff is added back)
            menu_item.quantity += abs(diff)

        # Update database entries
        if new_qty == 0:
            if existing_order:
                db.delete(existing_order)
        else:
            if existing_order:
                existing_order.quantity = new_qty
            else:
                new_order = ActiveOrder(
                    table_number=request.table_number,
                    menu_item_id=item.menu_item_id,
                    quantity=new_qty
                )
                db.add(new_order)

    db.commit()
    return {"message": "Order updated successfully"}


# --- Billing Endpoints ---

@app.get("/api/bills/{table_no}", response_model=BillResponse)
def get_bill(table_no: int, guests: Optional[int] = None, db: Session = Depends(get_db)):
    """Pre-calculates the bill, including subtotal, 10% tax, and 10% discount if subtotal > 2000, and splits it if guests specified"""
    if table_no < 1 or table_no > 10:
        raise HTTPException(status_code=400, detail="Invalid table number. Must be between 1 and 10.")
    if guests is not None and guests < 1:
        raise HTTPException(status_code=400, detail="Number of guests must be at least 1.")

    active_orders = db.query(ActiveOrder).filter(ActiveOrder.table_number == table_no).all()
    if not active_orders:
        raise HTTPException(status_code=404, detail=f"No active orders found for Table {table_no}")

    bill_items = []
    subtotal = 0.0

    for order in active_orders:
        item_cost = order.quantity * order.menu_item.price
        subtotal += item_cost
        bill_items.append(
            BillItemResponse(
                name=order.menu_item.name,
                quantity=order.quantity,
                price=order.menu_item.price,
                total_price=item_cost
            )
        )

    # Tax is 10%
    tax = subtotal * 0.10
    
    # Discount is 10% if subtotal is above 2000
    discount = 0.0
    if subtotal > 2000.0:
        discount = subtotal * 0.10

    grand_total = subtotal + tax - discount
    amount_per_person = round(grand_total / guests, 2) if guests and guests > 0 else None

    return BillResponse(
        table_number=table_no,
        items=bill_items,
        subtotal=round(subtotal, 2),
        tax=round(tax, 2),
        discount=round(discount, 2),
        grand_total=round(grand_total, 2),
        guests=guests,
        amount_per_person=amount_per_person
    )


@app.post("/api/checkout/{table_no}")
def checkout_table(table_no: int, db: Session = Depends(get_db)):
    """
    Generates and processes the checkout payment for a table.
    Saves details to history and clears active orders (equivalent to saveOrderHistory and table clear).
    """
    if table_no < 1 or table_no > 10:
        raise HTTPException(status_code=400, detail="Invalid table number. Must be between 1 and 10.")
    # 1. Fetch active orders
    active_orders = db.query(ActiveOrder).filter(ActiveOrder.table_number == table_no).all()
    if not active_orders:
        raise HTTPException(status_code=404, detail=f"No active orders found for Table {table_no}")

    # 2. Calculate totals
    subtotal = 0.0
    for order in active_orders:
        subtotal += order.quantity * order.menu_item.price

    tax = subtotal * 0.10
    discount = 0.0
    if subtotal > 2000.0:
        discount = subtotal * 0.10
    
    grand_total = subtotal + tax - discount

    # 3. Create Order History record
    history_record = OrderHistory(
        table_number=table_no,
        total_amount=round(grand_total, 2)
    )
    db.add(history_record)
    db.flush() # Flush to get history_record.id

    # 4. Save individual items to history
    for order in active_orders:
        history_item = OrderHistoryItem(
            order_history_id=history_record.id,
            item_name=order.menu_item.name,
            quantity=order.quantity,
            price=order.menu_item.price
        )
        db.add(history_item)
        
        # Delete active order row
        db.delete(order)

    db.commit()
    return {
        "message": f"Checkout successful. Table {table_no} is now vacant.",
        "grand_total": round(grand_total, 2)
    }


# --- History Endpoint ---

@app.get("/api/history", response_model=List[OrderHistoryResponse])
def get_history(db: Session = Depends(get_db)):
    """Fetch checkout history log (equivalent to reading order_history.txt)"""
    return db.query(OrderHistory).order_by(OrderHistory.timestamp.desc()).all()
