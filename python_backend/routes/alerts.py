from flask import Blueprint, request, jsonify
from models import db, Alert, AlertCategory, Admin
from datetime import datetime, timedelta

alerts_bp = Blueprint('alerts', __name__)

@alerts_bp.route('/create', methods=['POST'])
def create_alert():
    try:
        data = request.get_json()
        
        admin_id = data.get('adminId')
        
        # Verify admin exists
        admin = Admin.query.get(admin_id)
        if not admin:
            return jsonify({'success': False, 'message': 'Admin not found'}), 404
        
        alert = Alert(
            admin_id=admin_id,
            title=data.get('title'),
            message=data.get('message'),
            category=AlertCategory(data.get('category', 'INFO')),
            area=data.get('area'),
            radius_km=data.get('radiusKm', 5),
            expires_at=datetime.utcnow() + timedelta(days=7)  # Default 7 days expiry
        )
        
        db.session.add(alert)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Alert created successfully',
            'alertId': alert.id
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@alerts_bp.route('/active', methods=['GET'])
def get_active_alerts():
    try:
        now = datetime.utcnow()
        alerts = Alert.query.filter(
            Alert.is_active == True,
            (Alert.expires_at > now) | (Alert.expires_at == None)
        ).order_by(Alert.created_at.desc()).all()
        
        return jsonify({
            'success': True,
            'alerts': [{
                'id': a.id,
                'title': a.title,
                'message': a.message,
                'category': a.category.value,
                'area': a.area,
                'radiusKm': a.radius_km,
                'createdAt': a.created_at.isoformat() if a.created_at else None,
                'expiresAt': a.expires_at.isoformat() if a.expires_at else None,
                'admin': {
                    'id': a.admin.id if a.admin else None,
                    'fullName': a.admin.full_name if a.admin else None,
                    'department': a.admin.department.value if a.admin else None
                }
            } for a in alerts]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@alerts_bp.route('/all', methods=['GET'])
def get_all_alerts():
    try:
        alerts = Alert.query.order_by(Alert.created_at.desc()).all()
        
        return jsonify({
            'success': True,
            'alerts': [{
                'id': a.id,
                'title': a.title,
                'message': a.message,
                'category': a.category.value,
                'area': a.area,
                'radiusKm': a.radius_km,
                'isActive': a.is_active,
                'createdAt': a.created_at.isoformat() if a.created_at else None,
                'expiresAt': a.expires_at.isoformat() if a.expires_at else None,
                'admin': {
                    'id': a.admin.id if a.admin else None,
                    'fullName': a.admin.full_name if a.admin else None
                }
            } for a in alerts]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@alerts_bp.route('/<int:alert_id>/deactivate', methods=['PUT'])
def deactivate_alert(alert_id):
    try:
        alert = Alert.query.get(alert_id)
        if not alert:
            return jsonify({'success': False, 'message': 'Alert not found'}), 404
        
        alert.is_active = False
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Alert deactivated'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500
