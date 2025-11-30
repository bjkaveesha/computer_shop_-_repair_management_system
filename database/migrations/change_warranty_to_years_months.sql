-- Migration: Change Warranty from Days to Years and Months
-- This migration changes the warranty period storage from days to separate years and months fields

USE Computer_shop;

-- Drop the old Warranty_Period_Days column
ALTER TABLE product 
DROP COLUMN IF EXISTS Warranty_Period_Days;

-- Add Warranty_Period_Years column
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Period_Years INT DEFAULT NULL;

-- Add Warranty_Period_Months column
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Period_Months INT DEFAULT NULL;

-- Drop old index if exists
DROP INDEX IF EXISTS idx_product_warranty ON product;

-- Create new index for warranty queries
CREATE INDEX IF NOT EXISTS idx_product_warranty ON product(Warranty_Period_Years, Warranty_Period_Months);

