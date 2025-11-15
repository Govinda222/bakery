# models.py
from datetime import datetime
from extensions import db
from werkzeug.security import generate_password_hash, check_password_hash
import json

class User(db.Model):
    __tablename__ = "user"
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(128), unique=True, nullable=False)
    email = db.Column(db.String(256), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    phone = db.Column(db.String(64), nullable=True)
    address = db.Column(db.Text, nullable=True)
    
    # role present (customer, baker, admin, etc.)
    role = db.Column(db.String(30), default="customer", nullable=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "phone": self.phone,
            "address": self.address,
            "role": self.role
        }

    def set_password(self, raw_password):
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password):
        return check_password_hash(self.password_hash, raw_password)

class Order(db.Model):
    __tablename__ = "orders"
    id = db.Column(db.Integer, primary_key=True)
    
    # Use user.id as the foreign key
    customer_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=True)  
    
    # Store snapshot of customer info at time of order
    customer_name = db.Column(db.String(256), nullable=True)
    customer_phone = db.Column(db.String(64), nullable=True)
    customer_address = db.Column(db.Text, nullable=True)

    status = db.Column(db.String(64), nullable=False, default='pending')
    total_amount = db.Column(db.Float, nullable=False, default=0.0)   # <-- ADDED (mandatory)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationship to user and order items
    customer = db.relationship("User")
    items = db.relationship('OrderItem', backref='order', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "customer_id": self.customer_id,
            "customer_name": self.customer_name,
            "customer_phone": self.customer_phone,
            "customer_address": self.customer_address,
            "status": self.status,
            "total_amount": self.total_amount,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "items": [it.to_dict() for it in self.items] if hasattr(self, 'items') else []
        }

class Product(db.Model):
    __tablename__ = "products"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    price = db.Column(db.Float, nullable=False, default=0)
    sku = db.Column(db.String(120))
    stock = db.Column(db.Integer, default=0)
    data_product_id = db.Column(db.String(120), unique=True)
    image_url = db.Column(db.String(1024))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class OrderItem(db.Model):
    __tablename__ = "order_items"
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=True)
    
    price = db.Column(db.Float, nullable=False) # This will be the FINAL price
    quantity = db.Column(db.Integer, nullable=False)
    
    custom_details = db.Column(db.Text, nullable=True)
    item_options = db.Column(db.Text, nullable=True)

    # Relationship to Product
    product = db.relationship("Product")

    def to_dict(self):
        # Helper to send item data as JSON
        product_name = self.product.name if self.product else "Custom Item"
        return {
            "id": self.id,
            "product_id": self.product_id,
            "product_name": product_name,
            "price": self.price,
            "quantity": self.quantity,
            "custom_details": json.loads(self.custom_details) if self.custom_details else None,
            "item_options": json.loads(self.item_options) if self.item_options else None
        }
