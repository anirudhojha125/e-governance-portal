"""
Script to create admin accounts with properly hashed passwords for Python backend.
Run this after setting up the database.
"""

from app import create_app
from models import db, Admin, AdminDepartment
from werkzeug.security import generate_password_hash

# Admin accounts to create
ADMINS = [
    {
        'username': 'superadmin',
        'password': 'admin123',
        'full_name': 'Super Administrator',
        'email': 'superadmin@egov.com',
        'department': AdminDepartment.MUNICIPAL
    },
    {
        'username': 'municipal_head',
        'password': 'admin123',
        'full_name': 'Municipal Department Head',
        'email': 'municipal@egov.com',
        'department': AdminDepartment.MUNICIPAL
    },
    {
        'username': 'traffic_head',
        'password': 'admin123',
        'full_name': 'Traffic Police Head',
        'email': 'traffic@egov.com',
        'department': AdminDepartment.TRAFFIC
    },
    {
        'username': 'crime_head',
        'password': 'admin123',
        'full_name': 'Crime Branch Head',
        'email': 'crime@egov.com',
        'department': AdminDepartment.CRIME
    }
]

def create_admins():
    app = create_app()
    
    with app.app_context():
        print("Creating admin accounts...")
        print("-" * 50)
        
        for admin_data in ADMINS:
            # Check if admin already exists
            existing = Admin.query.filter_by(username=admin_data['username']).first()
            if existing:
                print(f"Admin '{admin_data['username']}' already exists. Skipping.")
                continue
            
            # Create new admin with hashed password
            admin = Admin(
                username=admin_data['username'],
                password=generate_password_hash(admin_data['password']),
                full_name=admin_data['full_name'],
                email=admin_data['email'],
                department=admin_data['department']
            )
            
            db.session.add(admin)
            print(f"Created: {admin_data['username']} ({admin_data['department'].value})")
        
        db.session.commit()
        print("-" * 50)
        print("Admin accounts created successfully!")
        print("\nLogin Credentials:")
        print("Username: superadmin")
        print("Password: admin123")
        print("Department: Municipal Corporation")

if __name__ == '__main__':
    create_admins()
