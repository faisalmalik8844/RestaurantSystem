import os
from database import SessionLocal, engine, Base
from models import MenuItem

def seed_db():
    # Create tables if they do not exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if we already have items in the database
        if db.query(MenuItem).count() > 0:
            print("Database already contains menu items. Skipping seeding.")
            return

        # Check if menu.txt exists relative to seed.py directory
        menu_file_path = os.path.join(os.path.dirname(__file__), "menu.txt")
        if not os.path.exists(menu_file_path):
            print(f"Error: {menu_file_path} not found. Cannot seed database.")
            return

        print(f"Reading {menu_file_path} to seed database...")
        with open(menu_file_path, "r") as file:
            for line in file:
                line = line.strip()
                if not line:
                    continue
                
                # Split line by commas
                parts = line.split(",")
                if len(parts) == 3:
                    name, price_str, quantity_str = parts
                    try:
                        price = float(price_str)
                        quantity = int(quantity_str)
                        
                        # Create database object
                        new_item = MenuItem(name=name, price=price, quantity=quantity)
                        db.add(new_item)
                        print(f"Added item: {name} | Price: {price} | Stock: {quantity}")
                    except ValueError as e:
                        print(f"Skipping invalid line: '{line}' due to parse error: {e}")
            
            # Commit the transaction
            db.commit()
            print("Database seeding completed successfully!")
            
    except Exception as e:
        db.rollback()
        print(f"An error occurred while seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
