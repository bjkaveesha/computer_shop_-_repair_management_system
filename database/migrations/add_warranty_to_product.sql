-- Migration: Add Warranty Period to Product Table
-- This migration adds warranty period information to products

USE Computer_shop;

-- Add Warranty_Period_Days column to product table
-- This represents the warranty period in days (e.g., 365 for 1 year, 730 for 2 years)
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Period_Days INT DEFAULT NULL 

-- Add Warranty_Type column to product table (optional: manufacturer, extended, standard)
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Type VARCHAR(50) DEFAULT NULL 

-- Add Warranty_Description column for additional warranty details
ALTER TABLE product 
ADD COLUMN IF NOT EXISTS Warranty_Description TEXT DEFAULT NULL 

-- Create index for warranty queries
CREATE INDEX IF NOT EXISTS idx_product_warranty ON product(Warranty_Period_Days);

