# E-Governance Portal - Python Version

This is the Python Flask version of the E-Governance Portal. No Java required!

## Requirements

- **Python 3.8+** (Download from https://python.org)
- **XAMPP MySQL** (only MySQL needed, Apache NOT required)

## Quick Start

### 1. Ensure Database is Set Up
```
XAMPP Control Panel → Start MySQL only
```
The database `egovernance_db` should already be created from previous setup.

### 2. Run the Python Server

**Option A: Double-click to run**
```
Double-click: run.bat
```

**Option B: Command line**
```bash
cd "python_backend"

# Create virtual environment (first time only)
python -m venv venv

# Activate virtual environment
venv\Scripts\activate.bat

# Install dependencies (first time only)
pip install -r requirements.txt

# Run the server
python app.py
```

### 3. Access the Portal

| Portal | URL |
|--------|-----|
| **Citizen Portal** | http://localhost:5000 |
| **Admin Dashboard** | http://localhost:5000/admin |
| **API** | http://localhost:5000/api |

## Default Login Credentials

**Admin Accounts:**
| Username | Password | Department |
|----------|----------|------------|
| admin_municipal | admin123 | Municipal |
| admin_traffic | admin123 | Traffic |
| admin_crime | admin123 | Crime |

**Citizen:**
- Register new accounts at http://localhost:5000

## Project Structure

```
python_backend/
├── app.py              # Main Flask application
├── config.py         # Configuration settings
├── models.py         # SQLAlchemy database models
├── requirements.txt  # Python dependencies
├── run.bat          # Windows starter script
├── routes/          # API route handlers
│   ├── __init__.py
│   ├── auth.py      # Authentication endpoints
│   ├── complaints.py # Complaint management
│   ├── alerts.py    # Public alerts
│   └── dashboard.py # Analytics & statistics
└── static/          # Frontend HTML/CSS/JS
    ├── citizen/
    ├── admin/
    └── assets/
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new citizen
- `POST /api/auth/login` - Citizen login
- `POST /api/auth/admin/login` - Admin login

### Complaints
- `POST /api/complaints/create` - Create complaint (with image upload)
- `GET /api/complaints/user/<id>` - Get user's complaints
- `GET /api/complaints/all` - Get all complaints (admin)
- `PUT /api/complaints/<id>/status` - Update complaint status

### Alerts
- `GET /api/alerts/active` - Get active alerts
- `GET /api/alerts/all` - Get all alerts
- `POST /api/alerts/create` - Create new alert (admin)

### Dashboard
- `GET /api/dashboard/stats` - Get statistics
- `GET /api/dashboard/complaints/by-category` - Category distribution
- `GET /api/dashboard/complaints/by-status` - Status distribution

## Troubleshooting

### Python not found?
- Install Python 3.8+ from https://python.org
- Check "Add Python to PATH" during installation

### Database connection failed?
- Ensure XAMPP MySQL is running
- Check `config.py` for correct database URL
- Default: `mysql+pymysql://root:@localhost:3306/egovernance_db`

### Port 5000 in use?
```python
# Edit app.py, change:
app.run(host='0.0.0.0', port=5001, debug=True)  # Use different port
```

### MySQL driver not found?
```bash
pip install PyMySQL cryptography
```

## Features

- User registration and login
- Complaint submission with image upload
- Location tracking with GPS and maps
- Real-time status updates
- Admin dashboard with analytics
- Public alerts system
- Responsive design
- Chart.js visualizations

## Technology Stack

- **Backend:** Flask, SQLAlchemy, Flask-CORS
- **Database:** MySQL (via PyMySQL)
- **Security:** Werkzeug password hashing
- **Frontend:** HTML, CSS, JavaScript, Leaflet.js, Chart.js

---

**No Java Required!** Everything runs with Python + MySQL only.
