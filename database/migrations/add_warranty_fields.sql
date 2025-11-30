-- Migration: Add Warranty Fields to Product Table
-- Date: 2025-01-XX
-- Description: Adds Warranty_Year, Warranty_Month, and Warranty_Details columns to the product table

-- Add warranty columns to product table
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Year INT NULL AFTER Image_URL,
ADD COLUMN IF NOT EXISTS Warranty_Month INT NULL AFTER Warranty_Year,
ADD COLUMN IF NOT EXISTS Warranty_Details TEXT NULL AFTER Warranty_Month;

-- Add comments to document the columns
ALTER TABLE product 
MODIFY COLUMN Warranty_Year INT NULL COMMENT 'Warranty period in years',
MODIFY COLUMN Warranty_Month INT NULL COMMENT 'Additional warranty period in months (0-11)',
MODIFY COLUMN Warranty_Details TEXT NULL COMMENT 'Additional warranty information and terms';

