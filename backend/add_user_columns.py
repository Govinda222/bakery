# add_user_columns.py
# Run: python add_user_columns.py

from extensions import db
import sqlalchemy as sa

conn = db.engine.raw_connection()
cursor = conn.cursor()

def safe_execute(sql):
    try:
        cursor.execute(sql)
        print("OK:", sql)
    except Exception as e:
        print("SKIP/ERROR:", sql, "->", e)

# Add user columns if not exist (SQLite will allow ADD COLUMN)
safe_execute("ALTER TABLE user ADD COLUMN phone VARCHAR(64)")
safe_execute("ALTER TABLE user ADD COLUMN address TEXT")

# Add order columns (adjust table name if needed)
safe_execute("ALTER TABLE orders ADD COLUMN customer_name VARCHAR(256)")
safe_execute("ALTER TABLE orders ADD COLUMN customer_phone VARCHAR(64)")
safe_execute("ALTER TABLE orders ADD COLUMN customer_address TEXT")

conn.commit()
cursor.close()
conn.close()
print("Done. Restart Flask app.")
