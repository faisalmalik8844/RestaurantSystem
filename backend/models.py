from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class MenuItem(Base):
    __tablename__ = "menu_items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    price = Column(Float, nullable=False)
    quantity = Column(Integer, default=0)  # Available stock

    # Relationship to access active orders for this menu item
    active_orders = relationship("ActiveOrder", back_populates="menu_item", cascade="all, delete-orphan")


class ActiveOrder(Base):
    __tablename__ = "active_orders"

    id = Column(Integer, primary_key=True, index=True)
    table_number = Column(Integer, nullable=False)  # Table ID (1 to 10)
    menu_item_id = Column(Integer, ForeignKey("menu_items.id"), nullable=False)
    quantity = Column(Integer, nullable=False)

    # Relationships
    menu_item = relationship("MenuItem", back_populates="active_orders")


class OrderHistory(Base):
    __tablename__ = "order_history"

    id = Column(Integer, primary_key=True, index=True)
    table_number = Column(Integer, nullable=False)
    total_amount = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    # Relationship to get items that belong to this bill
    items = relationship("OrderHistoryItem", back_populates="order_history", cascade="all, delete")


class OrderHistoryItem(Base):
    __tablename__ = "order_history_items"

    id = Column(Integer, primary_key=True, index=True)
    order_history_id = Column(Integer, ForeignKey("order_history.id"), nullable=False)
    item_name = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)

    # Relationship back to parent order history record
    order_history = relationship("OrderHistory", back_populates="items")
