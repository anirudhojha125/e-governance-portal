-- ============================================
-- Add is_verified column to admins table
-- for superadmin verification workflow
-- ============================================

-- Add is_verified column (default false for new registrations)
ALTER TABLE admins 
ADD COLUMN is_verified BOOLEAN NOT NULL DEFAULT FALSE 
AFTER is_active;

-- Update existing superadmin accounts to be verified
UPDATE admins 
SET is_verified = TRUE 
WHERE role = 'SUPERADMIN';

-- Update existing regular admins to be verified (they were created before this feature)
UPDATE admins 
SET is_verified = TRUE 
WHERE role = 'ADMIN' AND is_verified = FALSE;

-- Show the updated table structure
DESCRIBE admins;
