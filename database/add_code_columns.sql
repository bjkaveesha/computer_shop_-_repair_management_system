-- Migration script to add Category_Code and Product_Code columns
-- Run this script to enable storing auto-generated codes
-- MySQL version - handles column existence check manually

-- Database: Computer_shop
USE Computer_shop;

-- Add Category_Code column (skip if already exists)
SET @dbname = DATABASE();
SET @tablename = 'category';
SET @columnname = 'Category_Code';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (TABLE_SCHEMA = @dbname)
      AND (TABLE_NAME = @tablename)
      AND (COLUMN_NAME = @columnname)
  ) > 0,
  'SELECT 1', -- Column exists, do nothing
  CONCAT('ALTER TABLE ', @tablename, ' ADD COLUMN ', @columnname, ' VARCHAR(20) UNIQUE AFTER Category_ID')
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Add Product_Code column (skip if already exists)
SET @tablename = 'product';
SET @columnname = 'Product_Code';
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      (TABLE_SCHEMA = @dbname)
      AND (TABLE_NAME = @tablename)
      AND (COLUMN_NAME = @columnname)
  ) > 0,
  'SELECT 1', -- Column exists, do nothing
  CONCAT('ALTER TABLE ', @tablename, ' ADD COLUMN ', @columnname, ' VARCHAR(20) UNIQUE AFTER Product_Id')
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Generate codes for existing categories that don't have one
UPDATE category 
SET Category_Code = CONCAT('cat', LPAD(Category_ID, 3, '0'))
WHERE Category_Code IS NULL OR Category_Code = '';

-- Generate codes for existing products that don't have one
UPDATE product 
SET Product_Code = CONCAT('prd', LPAD(Product_Id, 3, '0'))
WHERE Product_Code IS NULL OR Product_Code = '';

