-- Update database schema for Python backend compatibility

USE egovernance_db;

-- Add missing columns to admins table if they don't exist
SET @dbname = DATABASE();
SET @tablename = "admins";
SET @columnname = "phone";

SET @sql = IF(
    NOT EXISTS(
        SELECT * FROM information_schema.columns 
        WHERE table_schema = @dbname 
        AND table_name = @tablename 
        AND column_name = @columnname
    ),
    CONCAT('ALTER TABLE ', @tablename, ' ADD COLUMN ', @columnname, ' VARCHAR(20) AFTER email'),
    'SELECT "phone column already exists"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add updated_at column if it doesn't exist
SET @columnname = "updated_at";
SET @sql = IF(
    NOT EXISTS(
        SELECT * FROM information_schema.columns 
        WHERE table_schema = @dbname 
        AND table_name = @tablename 
        AND column_name = @columnname
    ),
    CONCAT('ALTER TABLE ', @tablename, ' ADD COLUMN ', @columnname, ' TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at'),
    'SELECT "updated_at column already exists"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Insert default admin accounts with plain passwords
-- (Python will hash them properly when we use the create_admin.py script)
INSERT INTO admins (username, password, full_name, email, department, is_active) VALUES
('superadmin', '$2b$12$dummyhash', 'Super Administrator', 'superadmin@egov.com', 'MUNICIPAL', 1),
('municipal_head', '$2b$12$dummyhash', 'Municipal Department Head', 'municipal@egov.com', 'MUNICIPAL', 1),
('traffic_head', '$2b$12$dummyhash', 'Traffic Police Head', 'traffic@egov.com', 'TRAFFIC', 1),
('crime_head', '$2b$12$dummyhash', 'Crime Branch Head', 'crime@egov.com', 'CRIME', 1)
ON DUPLICATE KEY UPDATE username=username;

-- Update the passwords with properly hashed versions (we'll do this via Python)
SELECT 'Schema updated. Now run: python create_admin.py' as message;
