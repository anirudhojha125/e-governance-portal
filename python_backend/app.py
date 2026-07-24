from flask import Flask, send_from_directory, render_template
from flask_cors import CORS
from config import Config
from models import db
import os

# Create Flask app
def create_app():
    app = Flask(__name__, static_folder='static', template_folder='templates')
    app.config.from_object(Config)
    
    # Initialize extensions
    db.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}})
    
    # Create upload folder
    os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
    
    # Register blueprints
    from routes.auth import auth_bp
    from routes.complaints import complaints_bp
    from routes.alerts import alerts_bp
    from routes.dashboard import dashboard_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(complaints_bp, url_prefix='/api/complaints')
    app.register_blueprint(alerts_bp, url_prefix='/api/alerts')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    
    # Static file routes
    @app.route('/')
    def index():
        return send_from_directory('static/citizen', 'index.html')
    
    @app.route('/admin')
    def admin():
        return send_from_directory('static/admin', 'index.html')
    
    @app.route('/<path:path>')
    def serve_static(path):
        return send_from_directory('static', path)
    
    # Serve uploaded files
    @app.route('/uploads/<path:filename>')
    def serve_upload(filename):
        return send_from_directory(Config.UPLOAD_FOLDER, filename)
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return {'success': False, 'message': 'Not found'}, 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return {'success': False, 'message': 'Internal server error'}, 500
    
    return app

if __name__ == '__main__':
    app = create_app()
    
    with app.app_context():
        db.create_all()
        print("Database tables created!")
    
    print("E-Governance Portal running on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
