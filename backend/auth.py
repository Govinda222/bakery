# auth.py
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
from datetime import timedelta

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/register", methods=["POST"])
def register():
    # import inside function to avoid circular import
    from extensions import db
    from models import User
    
    data = request.get_json() or {} # Use get_json()
    
    email = data.get('email')
    password = data.get('password')
    username = data.get('username')
    phone = data.get('phone')        
    address = data.get('address')
    role = data.get('role', 'customer') # <-- Get the role

    if not email or not password or not username:
        return jsonify({"msg": "Email, password, and username are required"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"msg": "Email already exists"}), 409
    if User.query.filter_by(username=username).first():
        return jsonify({"msg": "Username already exists"}), 409

    user = User(
        username=username,
        email=email,
        phone=phone,
        address=address,
        role=role  # <-- Pass the role
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    
    # Create token using string version of ID
    access_token = create_access_token(identity=str(user.id))
    
    return jsonify({
        "msg": "user created",
        "access_token": access_token,
        "user": user.to_dict() # Use the to_dict() method
    }), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    # import inside function
    from models import User

    data = request.get_json() or {} # Use get_json()
    email = data.get("email")
    password = data.get("password")
    role = data.get("role", None) # This is for the frontend's "Login as"

    if not email or not password:
        return jsonify({"msg": "email and password required"}), 400

    user = User.query.filter_by(email=email).first()
    
    if not user or not user.check_password(password):
        return jsonify({"msg": "bad credentials"}), 401

    # Check if user is trying to log in with the correct role UI
    if role and user.role != role:
        return jsonify({"msg": f"Login failed. You are not registered as a '{role}'."}), 403

    # Convert user.id to a string for the token
    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    
    # Return the full user object
    return jsonify({
        "access_token": token, 
        "user": user.to_dict()
    })