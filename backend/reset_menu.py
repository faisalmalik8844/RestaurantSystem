"""
reset_menu.py – Clears all existing menu items and re-seeds from menu.txt.
Run this while the FastAPI server is running (SQLite allows concurrent access).
"""
import os
from database import SessionLocal, engine, Base
from models import MenuItem

def reset_menu():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Delete all existing menu items
        deleted = db.query(MenuItem).delete()
        db.commit()
        print(f"Deleted {deleted} existing menu items.")

        menu_file_path = os.path.join(os.path.dirname(__file__), "menu.txt")
        if not os.path.exists(menu_file_path):
            print(f"Error: {menu_file_path} not found.")
            return

        count = 0
        with open(menu_file_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                parts = line.split(",")
                if len(parts) == 3:
                    name, price_str, qty_str = parts
                    try:
                        new_item = MenuItem(
                            name=name.strip(),
                            price=float(price_str.strip()),
                            quantity=int(qty_str.strip())
                        )
                        db.add(new_item)
                        count += 1
                    except ValueError as e:
                        print(f"  Skipping invalid line: '{line}' – {e}")

        db.commit()
        print(f"[OK] Successfully added {count} menu items!")

    except Exception as e:
        db.rollback()
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    reset_menu()
