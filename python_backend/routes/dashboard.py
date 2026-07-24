from flask import Blueprint, jsonify
from models import db, Complaint, ComplaintStatus, User, Alert
from sqlalchemy import func

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/stats', methods=['GET'])
def get_stats():
    try:
        # Complaint counts by status
        pending_count = Complaint.query.filter_by(status=ComplaintStatus.PENDING).count()
        in_progress_count = Complaint.query.filter_by(status=ComplaintStatus.IN_PROGRESS).count()
        resolved_count = Complaint.query.filter_by(status=ComplaintStatus.RESOLVED).count()
        rejected_count = Complaint.query.filter_by(status=ComplaintStatus.REJECTED).count()
        
        # Critical complaints (HIGH or CRITICAL severity)
        critical_count = Complaint.query.filter(
            Complaint.severity.in_(['HIGH', 'CRITICAL'])
        ).count()
        
        # Total users
        total_users = User.query.count()
        
        return jsonify({
            'success': True,
            'stats': {
                'totalPending': pending_count,
                'totalInProgress': in_progress_count,
                'totalResolved': resolved_count,
                'totalRejected': rejected_count,
                'criticalComplaints': critical_count,
                'totalUsers': total_users
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@dashboard_bp.route('/complaints/by-category', methods=['GET'])
def complaints_by_category():
    try:
        result = db.session.query(
            Complaint.category,
            func.count(Complaint.id).label('count')
        ).group_by(Complaint.category).all()
        
        category_data = {r[0].value: r[1] for r in result}
        
        return jsonify({
            'success': True,
            'categoryData': category_data
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@dashboard_bp.route('/complaints/by-status', methods=['GET'])
def complaints_by_status():
    try:
        result = db.session.query(
            Complaint.status,
            func.count(Complaint.id).label('count')
        ).group_by(Complaint.status).all()
        
        status_data = {r[0].value: r[1] for r in result}
        
        return jsonify({
            'success': True,
            'statusData': status_data
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@dashboard_bp.route('/recent-activity', methods=['GET'])
def get_recent_activity():
    try:
        # Get recent complaints
        recent_complaints = Complaint.query.order_by(
            Complaint.created_at.desc()
        ).limit(10).all()
        
        activity = []
        for c in recent_complaints:
            user = User.query.get(c.user_id)
            activity.append({
                'type': 'complaint',
                'id': c.id,
                'title': c.title,
                'category': c.category.value,
                'status': c.status.value,
                'userName': user.full_name if user else 'Unknown',
                'timestamp': c.created_at.isoformat() if c.created_at else None
            })
        
        return jsonify({
            'success': True,
            'activity': activity
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
