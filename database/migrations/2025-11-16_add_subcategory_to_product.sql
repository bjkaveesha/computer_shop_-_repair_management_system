-- Add Subcategory_ID to product table to track subcategory separately from legacy category
ALTER TABLE product 
  ADD COLUMN IF NOT EXISTS Subcategory_ID INT NULL;

-- Optional index for faster lookups
CREATE INDEX IF NOT EXISTS idx_product_subcategory_id ON product (Subcategory_ID);


