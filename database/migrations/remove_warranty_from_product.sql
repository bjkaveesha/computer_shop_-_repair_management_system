-- Migration: Remove Warranty Columns from Product Table
-- This migration removes warranty-related columns from the product table
-- Warranty information should be managed through the separate warranties table

USE Computer_shop;

-- Drop warranty-related columns from product table
ALTER TABLE product 
DROP COLUMN IF EXISTS Warranty_Period_Years;

ALTER TABLE product 
DROP COLUMN IF EXISTS Warranty_Period_Months;

ALTER TABLE product 
DROP COLUMN IF EXISTS Warranty_Type;

ALTER TABLE product 
DROP COLUMN IF EXISTS Warranty_Description;

-- Drop warranty index if it exists
DROP INDEX IF EXISTS idx_product_warranty ON product;

