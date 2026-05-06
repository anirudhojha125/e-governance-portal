from flask import Blueprint, request, jsonify, current_app
from models import db, Complaint, ComplaintStatus, ComplaintCategory, Severity, ComplaintUpdate, User
from werkzeug.utils import secure_filename
import os
from datetime import datetime

complaints_bp = Blueprint('complaints', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@complaints_bp.route('/create', methods=['POST'])
def create_complaint():
    try:
        # Handle form data (multipart for image upload)
        user_id = request.form.get('userId')
        title = request.form.get('title')
        description = request.form.get('description')
        category = request.form.get('category')
        severity = request.form.get('severity')
        latitude = request.form.get('latitude')
        longitude = request.form.get('longitude')
        address = request.form.get('address')
        
        # Handle image upload
        image_path = None
        if 'image' in request.files:
            file = request.files['image']
            if file and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{timestamp}_{filename}"
                file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
                file.save(file_path)
                image_path = f"/uploads/{filename}"
        
        # Create complaint
        complaint = Complaint(
            user_id=user_id,
            title=title,
            description=description,
            category=ComplaintCategory(category),
            severity=Severity(severity) if severity else Severity.MEDIUM,
            latitude=float(latitude) if latitude else None,
            longitude=float(longitude) if longitude else None,
            address=address,
            image_path=image_path
        )
        
        db.session.add(complaint)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Complaint created successfully',
            'complaintId': complaint.id
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@complaints_bp.route('/user/<int:user_id>', methods=['GET'])
def get_user_complaints(user_id):
    try:
        complaints = Complaint.query.filter_by(user_id=user_id).order_by(Complaint.created_at.desc()).all()
        
        return jsonify({
            'success': True,
            'complaints': [{
                'id': c.id,
                'title': c.title,
                'description': c.description,
                'category': c.category.value,
                'status': c.status.value,
                'severity': c.severity.value,
                'address': c.address,
                'latitude': float(c.latitude) if c.latitude else None,
                'longitude': float(c.longitude) if c.longitude else None,
                'imagePath': c.image_path,
                'adminNotes': c.admin_notes,
                'createdAt': c.created_at.isoformat() if c.created_at else None,
                'updatedAt': c.updated_at.isoformat() if c.updated_at else None
            } for c in complaints]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@complaints_bp.route('/all', methods=['GET'])
def get_all_complaints():
    try:
        complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()
        
        result = []
        for c in complaints:
            user = User.query.get(c.user_id)
            result.append({
                'id': c.id,
                'title': c.title,
                'description': c.description,
                'category': c.category.value,
                'status': c.status.value,
                'severity': c.severity.value,
                'address': c.address,
                'latitude': float(c.latitude) if c.latitude else None,
                'longitude': float(c.longitude) if c.longitude else None,
                'imagePath': c.image_path,
                'adminNotes': c.admin_notes,
                'createdAt': c.created_at.isoformat() if c.created_at else None,
                'updatedAt': c.updated_at.isoformat() if c.updated_at else None,
                'user': {
                    'id': user.id if user else None,
                    'fullName': user.full_name if user else None,
                    'phone': user.phone if user else None
                } if user else None
            })
        
        return jsonify({'success': True, 'complaints': result})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@complaints_bp.route('/<int:complaint_id>/status', methods=['PUT'])
def update_status(complaint_id):
    try:
        data = request.get_json()
        complaint = Complaint.query.get(complaint_id)
        
        if not complaint:
            return jsonify({'success': False, 'message': 'Complaint not found'}), 404
        
        old_status = complaint.status
        new_status = ComplaintStatus(data.get('status'))
        
        # Update complaint
        complaint.status = new_status
        if new_status == ComplaintStatus.RESOLVED:
            complaint.resolved_at = datetime.utcnow()
        
        # Add admin notes if provided
        if data.get('notes'):
            complaint.admin_notes = data.get('notes')
        
        # Create update record
        # Get admin ID from request or use default (1)
        admin_id = data.get('adminId') or 1
        
        update = ComplaintUpdate(
            complaint_id=complaint_id,
            status=new_status,
            message=data.get('notes') or f'Status changed from {old_status.value} to {new_status.value}',
            updated_by=admin_id
        )
        db.session.add(update)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Status updated successfully'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500
