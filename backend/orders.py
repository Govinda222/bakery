# orders.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError
import json # <-- Import the json library

# Import models from your extensions file, NOT db directly
from extensions import db
from models import Order, OrderItem, Product, User
from datetime import datetime

orders_bp = Blueprint('orders', __name__)

# -------------------------------------------------------------------
# Helper: resolve product by data_product_id or numeric id
# -------------------------------------------------------------------
def find_product_by_id(cart_product_id):
    if not cart_product_id:
        return None
    product = Product.query.filter_by(data_product_id=cart_product_id).first()
    if product:
        return product
    try:
        pid = int(cart_product_id)
        return Product.query.get(pid)
    except Exception:
        return None

# -------------------------------------------------------------------
# Create new order
# -------------------------------------------------------------------
@orders_bp.route("/orders", methods=["POST"])
@jwt_required(optional=True) # Allows logged in or guest checkout
def create_order():
    """
    Create an order with items.
    """
    try:
        data = request.get_json() or {}

        # These fields are now optional
        customer_name = data.get("customer_name")
        customer_phone = data.get("customer_phone")
        customer_address = data.get("customer_address")
        items = data.get("items", [])

        if not items:
            return jsonify({"msg": "No items in order"}), 400

        # Try to link user if logged in
        user_id = None
        try:
            user_id_str = get_jwt_identity() 
            if user_id_str:
                user_id = int(user_id_str)
                user = User.query.get(user_id)
                if user:
                    # If logged in, use their info as default
                    customer_name = customer_name or user.username
                    customer_phone = customer_phone or user.phone
                    customer_address = customer_address or user.address
        except Exception as e:
            print(f"Could not get user identity: {e}")
            user_id = None

        order = Order(
            customer_id=user_id,
            customer_name=customer_name,
            customer_phone=customer_phone,
            customer_address=customer_address,
            status="pending",
            created_at=datetime.utcnow()
        )
        db.session.add(order)
        db.session.flush()  # get order.id

        # --- THIS IS THE FIX ---
        total_order_price = 0.0
        # --- END FIX ---

        # Create OrderItems
        for it in items:
            cart_product_id = it.get("id") or it.get("data_product_id")
            product = find_product_by_id(cart_product_id)

            if not product and cart_product_id != "custom-cake-base":
                db.session.rollback()
                return jsonify({"msg": f"Product not found: {cart_product_id}"}), 400

            try:
                price = float(it.get("price", 0))
                quantity = int(it.get("quantity", 1))
                
                # --- THIS IS THE FIX ---
                total_order_price += price * quantity
                # --- END FIX ---
                
            except (TypeError, ValueError):
                db.session.rollback()
                return jsonify({"msg": f"Invalid price/quantity for {cart_product_id}"}), 400

            custom_details_dict = it.get("custom_details")
            options_dict = it.get("options")

            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id if product else None,
                price=price,
                quantity=quantity,
                custom_details=json.dumps(custom_details_dict) if custom_details_dict else None,
                item_options=json.dumps(options_dict) if options_dict else None
            )
            db.session.add(order_item)
        
        # --- THIS IS THE FIX ---
        # Save the final total to the order
        order.total_amount = total_order_price
        # --- END FIX ---
        
        db.session.commit()

        return jsonify({
            "msg": "Order created successfully",
            "order_id": order.id
        }), 201

    except SQLAlchemyError as e:
        db.session.rollback()
        print(f"SQLAlchemyError: {e}")
        return jsonify({"msg": "Database error", "error": str(e)}), 500
    except Exception as e:
        db.session.rollback()
        print(f"Exception: {e}")
        return jsonify({"msg": "Unexpected error", "error": str(e)}), 500


# -------------------------------------------------------------------
# Get all orders (for admin) or user's own orders
# -------------------------------------------------------------------
@orders_bp.route("/orders", methods=["GET"])
@jwt_required() # Not optional, must be logged in
def get_orders():
    try:
        user_id_str = get_jwt_identity()
        user_id = int(user_id_str)
        user = User.query.get(user_id)

        if not user:
            return jsonify({"msg": "User not found"}), 404

        if user.role in ["admin", "baker"]:
            orders = Order.query.order_by(Order.created_at.desc()).all()
        else:
            orders = Order.query.filter_by(customer_id=user.id).order_by(Order.created_at.desc()).all()

        return jsonify([o.to_dict() for o in orders]), 200

    except Exception as e:
        print(f"Error fetching orders: {e}")
        return jsonify({"msg": "Error fetching orders", "error": str(e)}), 500


# -------------------------------------------------------------------
# Get order details by ID
# -------------------------------------------------------------------
@orders_bp.route("/orders/<int:order_id>", methods=["GET"])
@jwt_required()
def get_order(order_id):
    try:
        order = Order.query.get(order_id)
        if not order:
            return jsonify({"msg": "Order not found"}), 404
        
        user_id_str = get_jwt_identity()
        user_id = int(user_id_str)
        user = User.query.get(user_id)

        if not user:
             return jsonify({"msg": "User not found"}), 404
        
        if order.customer_id == user.id or user.role in ["admin", "baker"]:
             return jsonify(order.to_dict()), 200
        else:
            return jsonify({"msg": "Unauthorized"}), 403

    except Exception as e:
        return jsonify({"msg": "Error fetching order", "error": str(e)}), 500


# -------------------------------------------------------------------
# Update order status (admin/baker only)
# -------------------------------------------------------------------
@orders_bp.route("/orders/<int:order_id>/status", methods=["PATCH"])
@jwt_required()
def update_order_status(order_id):
    try:
        user_id_str = get_jwt_identity()
        user_id = int(user_id_str)
        user = User.query.get(user_id)

        if not user or user.role not in ["admin", "baker"]:
            return jsonify({"msg": "Unauthorized"}), 403

        data = request.get_json() or {}
        new_status = data.get("status")
        if new_status not in ["pending", "accepted", "rejected"]:
            return jsonify({"msg": "Invalid status"}), 400

        order = Order.query.get(order_id)
        if not order:
            return jsonify({"msg": "Order not found"}), 404

        order.status = new_status
        db.session.commit()

        return jsonify({"msg": "Order status updated", "order": order.to_dict()}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"msg": "Error updating order", "error": str(e)}), 500