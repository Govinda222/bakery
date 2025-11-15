# create_db.py
from app import create_app
from extensions import db
from seed_products import seed_all # <-- Import the seeder function

# Create the app
app = create_app()

# Use the app context
with app.app_context():
    print("📦 Dropping all tables (if they exist)...")
    db.drop_all() # Start fresh
    
    print("📦 Creating all tables...")
    db.create_all()
    print("✅ All tables created successfully!")
    
    # Call the seeder function
    try:
        seed_all()
    except Exception as e:
        print(f"⚠️ Error during seeding: {e}")

print("Done.")