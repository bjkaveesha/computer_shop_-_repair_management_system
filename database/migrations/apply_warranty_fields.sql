-- Migration: Add Warranty Fields to Product Table
-- This script adds warranty columns to the product table

-- Use the Computer_shop database
USE Computer_shop;

-- Check current structure
DESCRIBE product;

-- Add warranty columns to product table
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Year INT NULL COMMENT 'Warranty period in years';

ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Month INT NULL COMMENT 'Additional warranty period in months (0-11)';

ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Details TEXT NULL COMMENT 'Additional warranty information and terms';

-- Verify the columns were added
SHOW COLUMNS FROM product LIKE 'Warranty%';

SELECT 'Warranty columns added successfully!' AS Status;

