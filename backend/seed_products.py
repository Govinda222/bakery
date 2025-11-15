# seed_products.py
from app import db # Changed import
from models import Product

# --- MOVED ALL LOGIC INTO THIS FUNCTION ---
def seed_all():
    """
    Seeds the database with all products.
    This function expects to be run inside an active app context.
    """
    
    # The complete product list
    products = [
        # Cakes
        {"data_product_id": "slide-1", "name": "Chocolate Berry Cake", "price": 500, "stock": 10},
        {"data_product_id": "slide-2", "name": "Carrot Cake", "price": 400, "stock": 10},
        {"data_product_id": "slide-3", "name": "Chocolate Raspberry Mousse Cake", "price": 500, "stock": 10},
        {"data_product_id": "slide-4", "name": "Mango Cake", "price": 420, "stock": 10},
        {"data_product_id": "slide-5", "name": "Simple Chocolate Fudge Cake", "price": 430, "stock": 10},
        {"data_product_id": "slide-6", "name": "Strawberry Mousse Cake", "price": 480, "stock": 10},
        
        # Cupcakes
        {"data_product_id": "slide-2-1", "name": "Apple Pie Cupcake", "price": 150, "stock": 20},
        {"data_product_id": "slide-2-2", "name": "Coconut Cream Cupcake", "price": 140, "stock": 20},
        {"data_product_id": "slide-2-3", "name": "Cookie Butter Cupcake", "price": 160, "stock": 20},
        {"data_product_id": "slide-2-4", "name": "Green Dream Pistachio Cupcake", "price": 170, "stock": 20},
        {"data_product_id": "slide-2-5", "name": "Ice Cream Cupcake", "price": 155, "stock": 20},
        {"data_product_id": "slide-2-6", "name": "Jam Donut Cupcake", "price": 165, "stock": 20},
        
        # Cookies
        {"data_product_id": "slide-3-1", "name": "Brown Butter White Chocolate Matcha Cookies", "price": 200, "stock": 30},
        {"data_product_id": "slide-3-2", "name": "Chocolate Cherry Cookies", "price": 190, "stock": 30},
        {"data_product_id": "slide-3-3", "name": "Cookies Set", "price": 350, "stock": 30},
        {"data_product_id": "slide-3-4", "name": "Double Chocolate Chip Cookies", "price": 180, "stock": 30},
        {"data_product_id": "slide-3-5", "name": "Peanut Butter Chocolate Swirl Cookies", "price": 210, "stock": 30},
        {"data_product_id": "slide-3-6", "name": "Red Velvet Cookies", "price": 200, "stock": 30},
        
        # Brownies
        {"data_product_id": "slide-4-1", "name": "Fudgy Triple Chocolate Brownies", "price": 250, "stock": 15},
        {"data_product_id": "slide-4-2", "name": "Matcha Brownies", "price": 240, "stock": 15},
        {"data_product_id": "slide-4-3", "name": "Nutty Brownies", "price": 230, "stock": 15},
        {"data_product_id": "slide-4-4", "name": "Red Velvet Cheesecake Brownies", "price": 260, "stock": 15},
        {"data_product_id": "slide-4-5", "name": "Triple Chocolate Espresso Brownies", "price": 270, "stock": 15},
        
        # Others
        {"data_product_id": "slide-5-1", "name": "Donuts", "price": 130, "stock": 25},
        {"data_product_id": "slide-5-2", "name": "Laddu", "price": 110, "stock": 25},
        {"data_product_id": "slide-5-3", "name": "Egg Tarts", "price": 120, "stock": 25},
        {"data_product_id": "slide-5-4", "name": "Macarons", "price": 150, "stock": 25},
        {"data_product_id": "slide-5-5", "name": "New York Style Bagels", "price": 140, "stock": 25},
        {"data_product_id": "slide-5-6", "name": "Strawberry Pie", "price": 160, "stock": 25},
        {
            "data_product_id": "custom-cake-base", 
            "name": "Custom Cake", 
            "price": 800, # This is the starting base price
            "stock": 999 
        }
    ]

    print("Seeding database with all products...")
    for p in products:
        exists = Product.query.filter_by(data_product_id=p['data_product_id']).first()
        if not exists:
            prod = Product(**p)
            db.session.add(prod)
            print(f"  Adding: {p['name']}")
        else:
            exists.price = p['price']
            exists.stock = p.get('stock', 0)
            print(f"  Updating: {p['name']}")

    db.session.commit()
    print("✅ Seeding done. All products are in the database.")