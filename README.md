# E-Governance Portal

A comprehensive civic issue reporting and management system built with **Python Flask**, MySQL, and modern web technologies.

## Features

### For Citizens:
- **User Registration & Login** - Secure authentication with email/phone
- **Report Issues** - Submit complaints with categories (Road, Garbage, Crime, etc.)
- **Location Tracking** - GPS and map-based location selection
- **Image Upload** - Attach photos to complaints
- **Real-time Status** - Track complaint status (Pending → In Progress → Resolved)
- **Local Alerts** - View important alerts and notifications
- **Responsive Design** - Works on mobile and desktop

### For Administrators:
- **Dashboard Overview** - Real-time statistics and analytics
- **Complaint Management** - View, filter, assign, and update complaints
- **Map View** - Geographic visualization of all complaints
- **Send Alerts** - Broadcast public alerts to citizens
- **Analytics** - Charts and reports on complaint trends
- **User Management** - View registered citizens

## Technology Stack

- **Backend:** Python 3.8+, Flask, SQLAlchemy
- **Database:** MySQL (XAMPP)
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Maps:** Leaflet.js with OpenStreetMap
- **Charts:** Chart.js
- **Security:** Werkzeug password hashing

## Prerequisites

1. **Python 3.8 or higher** (https://python.org)
2. **XAMPP** (MySQL only, Apache NOT needed)
3. **Modern web browser** (Chrome, Firefox, Edge)

## Quick Start

### Step 1: Start XAMPP MySQL
1. Open XAMPP Control Panel
2. Start **MySQL** only (Apache NOT required)
3. Database `egovernance_db` should already exist from previous setup

### Step 2: Run the Application

**Option A: Double-click (Windows)**
```
Double-click: python_backend\run.bat
```

**Option B: Command Line**
```bash
cd python_backend

# Create virtual environment (first time only)
python -m venv venv

# Activate virtual environment
venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# Install dependencies (first time only)
pip install -r requirements.txt

# Run the server
python app.py
```

### Step 3: Access the Portal

| Portal | URL |
|--------|-----|
| **Citizen Portal** | http://localhost:5000 |
| **Admin Dashboard** | http://localhost:5000/admin |
| **API** | http://localhost:5000/api |

## Default Login Credentials

### Admin Accounts:
| Username | Password | Department |
|----------|----------|------------|
| admin_municipal | admin123 | Municipal |
| admin_traffic | admin123 | Traffic |
| admin_crime | admin123 | Crime |

### Citizen Registration:
- Register new accounts through the citizen portal

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new citizen
- `POST /api/auth/login` - Citizen login
- `POST /api/auth/admin/login` - Admin login

### Complaints
- `POST /api/complaints/create` - Create new complaint (multipart/form-data with image)
- `GET /api/complaints/all` - Get all complaints
- `GET /api/complaints/user/{userId}` - Get user's complaints
- `PUT /api/complaints/{id}/status` - Update complaint status

### Alerts
- `GET /api/alerts/all` - Get all alerts
- `GET /api/alerts/active` - Get active alerts
- `POST /api/alerts/create` - Create new alert

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/complaints/by-category` - Get category distribution

## Project Structure

```
e governance project/
├── database/
│   ├── schema.sql           # Database schema
│   └── setup_db.bat         # Database setup script
├── python_backend/          # Python Flask Backend
│   ├── app.py              # Main Flask application
│   ├── config.py           # Configuration
│   ├── models.py           # SQLAlchemy models
│   ├── requirements.txt    # Python dependencies
│   ├── run.bat            # Windows starter script
│   ├── routes/            # API routes
│   │   ├── auth.py        # Authentication
│   │   ├── complaints.py  # Complaint management
│   │   ├── alerts.py      # Public alerts
│   │   └── dashboard.py   # Analytics
│   └── static/            # Frontend files
│       ├── citizen/       # Citizen portal
│       ├── admin/         # Admin dashboard
│       └── assets/        # CSS, JS, images
└── README.md
```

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

### Module not found errors?
```bash
pip install -r requirements.txt
```

## Security Features

- Passwords encrypted with Werkzeug hashing
- SQL injection protection via SQLAlchemy ORM
- XSS protection in frontend
- File upload validation

---

**Built with Python by E-Governance Development Team**
