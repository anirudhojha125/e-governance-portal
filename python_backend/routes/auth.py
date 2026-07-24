from flask import Blueprint, request, jsonify
from models import db, User, Admin, AdminDepartment, AdminRole
from werkzeug.security import generate_password_hash, check_password_hash
import bcrypt

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Check if email already exists
        existing_user = User.query.filter_by(email=data['email']).first()
        if existing_user:
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
        
        # Hash password
        password = generate_password_hash(data['password'])
        
        # Create new user
        new_user = User(
            full_name=data['fullName'],
            email=data['email'],
            phone=data['phone'],
            password=password,
            address=data.get('address'),
            city=data.get('city'),
            pincode=data.get('pincode')
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Registration successful',
            'userId': new_user.id,
            'fullName': new_user.full_name,
            'email': new_user.email,
            'role': 'CITIZEN'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        user = User.query.filter_by(email=email).first()
        
        if not user or not check_password_hash(user.password, password):
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        return jsonify({
            'success': True,
            'userId': user.id,
            'fullName': user.full_name,
            'email': user.email,
            'role': 'CITIZEN'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/admin/register', methods=['POST'])
def admin_register():
    """Register a new admin authority - requires superadmin verification"""
    try:
        data = request.get_json()
        
        # Check if username or email already exists
        existing_admin = Admin.query.filter(
            (Admin.username == data['username']) | (Admin.email == data['email'])
        ).first()
        
        if existing_admin:
            return jsonify({'success': False, 'message': 'Username or email already registered'}), 400
        
        # Hash password
        password = generate_password_hash(data['password'])
        
        # Create new admin (not verified yet)
        new_admin = Admin(
            username=data['username'],
            password=password,
            full_name=data['fullName'],
            email=data['email'],
            department=AdminDepartment(data['department']),
            role=AdminRole.OFFICER,
            is_active=True,
            is_verified=False  # Needs superadmin approval
        )
        
        db.session.add(new_admin)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Registration successful. Your account is pending superadmin verification.',
            'adminId': new_admin.id,
            'status': 'PENDING_VERIFICATION'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/admin/login', methods=['POST'])
def admin_login():
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        department = data.get('department')
        
        # Find admin
        admin = Admin.query.filter_by(username=username).first()
        
        if not admin:
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        if not check_password_hash(admin.password, password):
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        if admin.department.value != department:
            return jsonify({'success': False, 'message': 'Department mismatch'}), 401
        
        # Check if admin is verified (except for superadmin)
        if not admin.is_verified and admin.role != AdminRole.SUPER_ADMIN:
            return jsonify({
                'success': False,
                'message': 'Your account is pending verification. Please contact the superadmin.',
                'status': 'PENDING_VERIFICATION'
            }), 403
        
        return jsonify({
            'success': True,
            'adminId': admin.id,
            'fullName': admin.full_name,
            'email': admin.email,
            'username': admin.username,
            'department': admin.department.value,
            'role': admin.role.value,
            'isVerified': admin.is_verified
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/admin/pending', methods=['GET'])
def get_pending_admins():
    """Get all pending admin verifications - for superadmin"""
    try:
        pending_admins = Admin.query.filter_by(is_verified=False).all()
        return jsonify({
            'success': True,
            'admins': [{
                'id': a.id,
                'username': a.username,
                'fullName': a.full_name,
                'email': a.email,
                'department': a.department.value,
                'createdAt': a.created_at.isoformat() if a.created_at else None
            } for a in pending_admins]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/admin/verify/<int:admin_id>', methods=['POST'])
def verify_admin(admin_id):
    """Verify an admin - for superadmin only"""
    try:
        data = request.get_json()
        superadmin_id = data.get('superadminId')
        
        # Verify the requester is a superadmin
        superadmin = Admin.query.get(superadmin_id)
        if not superadmin or superadmin.role != AdminRole.SUPER_ADMIN:
            return jsonify({'success': False, 'message': 'Unauthorized. Superadmin access required.'}), 403
        
        # Find the admin to verify
        admin = Admin.query.get(admin_id)
        if not admin:
            return jsonify({'success': False, 'message': 'Admin not found'}), 404
        
        if admin.is_verified:
            return jsonify({'success': False, 'message': 'Admin is already verified'}), 400
        
        # Verify the admin
        admin.is_verified = True
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Admin {admin.username} has been verified successfully'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/admin/reject/<int:admin_id>', methods=['POST'])
def reject_admin(admin_id):
    """Reject and delete an admin registration - for superadmin only"""
    try:
        data = request.get_json()
        superadmin_id = data.get('superadminId')
        
        # Verify the requester is a superadmin
        superadmin = Admin.query.get(superadmin_id)
        if not superadmin or superadmin.role != AdminRole.SUPER_ADMIN:
            return jsonify({'success': False, 'message': 'Unauthorized. Superadmin access required.'}), 403
        
        # Find the admin to reject
        admin = Admin.query.get(admin_id)
        if not admin:
            return jsonify({'success': False, 'message': 'Admin not found'}), 404
        
        if admin.is_verified:
            return jsonify({'success': False, 'message': 'Cannot reject a verified admin'}), 400
        
        # Delete the unverified admin
        db.session.delete(admin)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'Admin registration for {admin.username} has been rejected and removed'
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@auth_bp.route('/users', methods=['GET'])
def get_users():
    try:
        users = User.query.all()
        return jsonify({
            'success': True,
            'users': [{
                'id': u.id,
                'fullName': u.full_name,
                'email': u.email,
                'phone': u.phone,
                'city': u.city,
                'createdAt': u.created_at.isoformat() if u.created_at else None
            } for u in users]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
