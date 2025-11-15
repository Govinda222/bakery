# uploads.py
import os
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required
from werkzeug.utils import secure_filename
import uuid # To create unique filenames

# Define allowed file extensions
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

uploads_bp = Blueprint("uploads", __name__)

def allowed_file(filename):
    """Checks if the file extension is allowed"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@uploads_bp.route("/upload-image", methods=["POST"])
@jwt_required() # Protect this route
def upload_image():
    # Check if a file was sent
    if 'file' not in request.files:
        return jsonify({"msg": "No file part in the request"}), 400
    
    file = request.files['file']
    
    # Check if filename is empty
    if file.filename == '':
        return jsonify({"msg": "No file selected"}), 400
    
    # Check if the file is an allowed type
    if file and allowed_file(file.filename):
        # 1. Get the file extension (e.g., .jpg)
        ext = file.filename.rsplit('.', 1)[1].lower()
        
        # 2. Create a unique, secure filename
        # (e.g., 123e4567-e89b-12d3-a456-426614174000.jpg)
        unique_filename = f"{uuid.uuid4()}.{ext}"
        
        # 3. Use secure_filename to avoid bad paths
        filename = secure_filename(unique_filename)
        
        # 4. Get the full save path from our Config
        save_path = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
        
        # 5. Save the file
        file.save(save_path)
        
        # 6. Return the public URL for the file
        # The frontend will use this to show the image
        public_url = f"/uploads/{filename}"
        
        return jsonify({
            "msg": "File uploaded successfully",
            "image_url": public_url
        }), 201
        
    else:
        return jsonify({"msg": "File type not allowed"}), 400