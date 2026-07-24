-- E-Governance Portal Database Schema
-- Run this in XAMPP MySQL (phpMyAdmin or MySQL console)

CREATE DATABASE IF NOT EXISTS egovernance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE egovernance_db;

-- Users table (Citizens)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(15) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(50),
    pincode VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Admin/Authority table
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    department ENUM('MUNICIPAL', 'TRAFFIC', 'CRIME', 'WATER', 'ELECTRICITY', 'SANITATION') NOT NULL,
    role ENUM('SUPER_ADMIN', 'DEPARTMENT_HEAD', 'OFFICER') DEFAULT 'OFFICER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Complaints/Issues table
CREATE TABLE IF NOT EXISTS complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category ENUM('ROAD', 'GARBAGE', 'STREETLIGHT', 'WATER', 'CRIME', 'ACCIDENT', 'HARASSMENT', 'SUSPICIOUS', 'OTHER') NOT NULL,
    severity ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') DEFAULT 'MEDIUM',
    status ENUM('PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') DEFAULT 'PENDING',
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    address TEXT,
    image_path VARCHAR(500),
    assigned_to INT,
    admin_notes TEXT,
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES admins(id) ON DELETE SET NULL
);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    category ENUM('INFO', 'WARNING', 'DANGER', 'SUCCESS') DEFAULT 'INFO',
    area VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    radius_km INT DEFAULT 5,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE CASCADE
);

-- Comments/Updates on complaints
CREATE TABLE IF NOT EXISTS complaint_updates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    complaint_id INT NOT NULL,
    updated_by INT NOT NULL,
    status ENUM('PENDING', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES admins(id) ON DELETE CASCADE
);

-- User notifications
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('STATUS_UPDATE', 'ALERT', 'ASSIGNMENT', 'RESOLUTION') NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Analytics view
CREATE VIEW complaint_analytics AS
SELECT 
    c.category,
    c.status,
    COUNT(*) as count,
    AVG(TIMESTAMPDIFF(HOUR, c.created_at, COALESCE(c.resolved_at, NOW()))) as avg_resolution_hours,
    MONTH(c.created_at) as month,
    YEAR(c.created_at) as year
FROM complaints c
GROUP BY c.category, c.status, MONTH(c.created_at), YEAR(c.created_at);

-- Insert sample admin accounts (password: admin123)
INSERT INTO admins (username, password, full_name, email, department, role) VALUES
('admin_municipal', '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqQzBZN0UfGNEgMKP1gG9QJP4K8y', 'Municipal Officer', 'municipal@egov.gov.in', 'MUNICIPAL', 'SUPER_ADMIN'),
('admin_traffic', '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqQzBZN0UfGNEgMKP1gG9QJP4K8y', 'Traffic Officer', 'traffic@egov.gov.in', 'TRAFFIC', 'DEPARTMENT_HEAD'),
('admin_crime', '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqQzBZN0UfGNEgMKP1gG9QJP4K8y', 'Crime Officer', 'crime@egov.gov.in', 'CRIME', 'DEPARTMENT_HEAD');

-- Note: Passwords are bcrypt hashed. For testing, use password: admin123
