# app.py
import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

# --- Robust imports for project-local modules ---
try:
    from .config import Config
    from .extensions import db, migrate, jwt, cors
except ImportError:
    from config import Config
    from extensions import db, migrate, jwt, cors

def create_app(config_object=Config):
    """
    Create and configure the Flask app.
    """
    app = Flask(__name__)
    app.config.from_object(config_object)

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})

    # Import models inside app context
    with app.app_context():
        try:
            from . import models
        except ImportError:
            import models

    # Register blueprints
    try:
        from .auth import auth_bp
        from .products import products_bp
        from .orders import orders_bp
        from .uploads import uploads_bp
    except ImportError:
        from auth import auth_bp
        from products import products_bp
        from orders import orders_bp
        from uploads import uploads_bp

    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(products_bp, url_prefix="/api")
    app.register_blueprint(orders_bp, url_prefix="/api")
    app.register_blueprint(uploads_bp, url_prefix="/api")

    # Small health route
    @app.route("/health")
    def health():
        return {"status": "ok"}

    # --- THIS IS THE FIX ---
    # This route lets the browser securely access the images
    @app.route('/uploads/<path:filename>')
    def serve_upload(filename):
        return send_from_directory(
            app.config['UPLOAD_FOLDER'], # <-- Fixed from UPLOAD_FLOOR
            filename
        )
    # --- END FIX ---

    return app

if __name__ == "__main__":
    app = create_app()
    
    # Ensure the upload folder exists
    upload_dir = app.config['UPLOAD_FOLDER']
    if not os.path.exists(upload_dir):
        os.makedirs(upload_dir)
        
    app.run(debug=True)