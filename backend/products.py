# products.py
from flask import Blueprint, jsonify, request
from sqlalchemy import or_ # Import 'or_' for searching

products_bp = Blueprint("products", __name__)

@products_bp.route("/products", methods=["GET"])
def list_products():
    # Import inside function to avoid circular import before app/db init
    from extensions import db
    from models import Product

    products = Product.query.order_by(Product.created_at.desc()).all()
    out = []
    for p in products:
        out.append({
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "price": p.price,
            "stock": p.stock,
            "data_product_id": p.data_product_id,
            "image_url": p.image_url
        })
    return jsonify(out)

@products_bp.route("/products/<int:pid>", methods=["GET"])
def get_product(pid):
    from models import Product
    p = Product.query.get_or_404(pid)
    return jsonify({
        "id": p.id,
        "name": p.name,
        "description": p.description,
        "price": p.price,
        "stock": p.stock,
        "data_product_id": p.data_product_id,
        "image_url": p.image_url
    })

# --- THIS IS THE NEW FUNCTION ---
@products_bp.route("/find-product", methods=["GET"])
def find_product():
    """
    Finds a product by name or data_product_id.
    Used by cart.js to fetch prices.
    e.g., /api/find-product?name=Carrot%20Cake
    """
    from models import Product
    
    name = request.args.get('name')
    if not name:
        return jsonify({"msg": "Missing product name"}), 400

    # Search by exact name OR by data_product_id
    product = Product.query.filter(
        or_(
            Product.name.ilike(f"%{name}%"),
            Product.data_product_id == name
        )
    ).first()

    if not product:
        return jsonify({"msg": "Product not found"}), 404

    # Return the same data as other endpoints
    return jsonify({
        "id": product.id,
        "name": product.name,
        "description": product.description,
        "price": product.price,
        "stock": product.stock,
        "data_product_id": product.data_product_id,
        "image_url": product.image_url
    })
# --- END NEW FUNCTION ---


@products_bp.route("/admin/products", methods=["POST"])
def create_product():
    from app import db
    from models import Product
    data = request.get_json() or {}
    p = Product(
        name=data.get("name"),
        description=data.get("description"),
        price=float(data.get("price", 0)),
        sku=data.get("sku"),
        stock=int(data.get("stock", 0)),
        data_product_id=data.get("data_product_id"),
        image_url=data.get("image_url")
    )
    db.session.add(p)
    db.session.commit()
    return jsonify({"msg": "created", "id": p.id}), 201