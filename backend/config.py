import os
from dotenv import load_dotenv

load_dotenv()

# This finds the correct path to your project
basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URI", "sqlite:///wisk_crumble.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-me")
    
    # --- ADD THIS LINE ---
    UPLOAD_FOLDER = os.path.join(basedir, 'uploads')