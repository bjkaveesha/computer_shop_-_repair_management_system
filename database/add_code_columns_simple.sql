-- Migration script to add Category_Code and Product_Code columns to MySQL database
-- Run this in MySQL (phpMyAdmin, MySQL Workbench, or command line)
-- Database: Computer_shop

USE Computer_shop;

-- Add Category_Code column to category table
ALTER TABLE category 
ADD COLUMN Category_Code VARCHAR(20) UNIQUE AFTER Category_ID;

-- Add Product_Code column to product table  
ALTER TABLE product 
ADD COLUMN Product_Code VARCHAR(20) UNIQUE AFTER Product_Id;

-- Generate codes for existing categories (cat001, cat002, etc.)
UPDATE category 
SET Category_Code = CONCAT('cat', LPAD(Category_ID, 3, '0'))
WHERE Category_Code IS NULL OR Category_Code = '';

-- Generate codes for existing products (prd001, prd002, etc.)
UPDATE product 
SET Product_Code = CONCAT('prd', LPAD(Product_Id, 3, '0'))
WHERE Product_Code IS NULL OR Product_Code = '';

