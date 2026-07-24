from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import enum

db = SQLAlchemy()

class UserRole(enum.Enum):
    CITIZEN = "CITIZEN"
    ADMIN = "ADMIN"

class ComplaintStatus(enum.Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    REJECTED = "REJECTED"

class ComplaintCategory(enum.Enum):
    ROAD = "ROAD"
    GARBAGE = "GARBAGE"
    STREETLIGHT = "STREETLIGHT"
    WATER = "WATER"
    CRIME = "CRIME"
    ACCIDENT = "ACCIDENT"
    HARASSMENT = "HARASSMENT"
    SUSPICIOUS = "SUSPICIOUS"
    OTHER = "OTHER"

class AlertCategory(enum.Enum):
    INFO = "INFO"
    WARNING = "WARNING"
    DANGER = "DANGER"
    SUCCESS = "SUCCESS"

class Severity(enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class AdminDepartment(enum.Enum):
    MUNICIPAL = "MUNICIPAL"
    TRAFFIC = "TRAFFIC"
    CRIME = "CRIME"
    WATER = "WATER"
    ELECTRICITY = "ELECTRICITY"
    SANITATION = "SANITATION"

class AdminRole(enum.Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    DEPARTMENT_HEAD = "DEPARTMENT_HEAD"
    OFFICER = "OFFICER"

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    full_name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    password = db.Column(db.String(255), nullable=False)
    address = db.Column(db.Text)
    city = db.Column(db.String(100))
    pincode = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    complaints = db.relationship('Complaint', backref='user', lazy=True)
    notifications = db.relationship('Notification', backref='user', lazy=True)

class Admin(db.Model):
    __tablename__ = 'admins'
    
    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    department = db.Column(db.Enum(AdminDepartment), nullable=False)
    role = db.Column(db.Enum(AdminRole), default=AdminRole.OFFICER)
    is_active = db.Column(db.Boolean, default=True)
    is_verified = db.Column(db.Boolean, default=False)  # Requires superadmin approval
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Complaint(db.Model):
    __tablename__ = 'complaints'
    
    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    user_id = db.Column(db.BigInteger, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.Enum(ComplaintCategory), nullable=False)
    status = db.Column(db.Enum(ComplaintStatus), default=ComplaintStatus.PENDING)
    severity = db.Column(db.Enum(Severity), default=Severity.MEDIUM)
    latitude = db.Column(db.Numeric(10, 8))
    longitude = db.Column(db.Numeric(11, 8))
    address = db.Column(db.Text)
    image_path = db.Column(db.String(500))
    admin_notes = db.Column(db.Text)
    resolved_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    updates = db.relationship('ComplaintUpdate', backref='complaint', lazy=True)

class ComplaintUpdate(db.Model):
    __tablename__ = 'complaint_updates'
    
    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    complaint_id = db.Column(db.BigInteger, db.ForeignKey('complaints.id'), nullable=False)
    updated_by = db.Column(db.BigInteger, db.ForeignKey('admins.id'), nullable=False)
    status = db.Column(db.Enum(ComplaintStatus), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Alert(db.Model):
    __tablename__ = 'alerts'
    
    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    admin_id = db.Column(db.BigInteger, db.ForeignKey('admins.id'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text, nullable=False)
    category = db.Column(db.Enum(AlertCategory), default=AlertCategory.INFO)
    area = db.Column(db.String(255))
    radius_km = db.Column(db.Integer)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime)
    
    admin = db.relationship('Admin', backref='alerts')

class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.BigInteger, primary_key=True, autoincrement=True)
    user_id = db.Column(db.BigInteger, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text, nullable=False)
    is_read = db.Column(db.Boolean, default=False)
    related_complaint_id = db.Column(db.BigInteger, db.ForeignKey('complaints.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
