-- Split category into parent_category and subcategory tables
-- Safe to run multiple times

CREATE TABLE IF NOT EXISTS parent_category (
  Parent_Category_ID INT AUTO_INCREMENT PRIMARY KEY,
  Parent_Category_Name VARCHAR(255) NOT NULL,
  Description TEXT NULL,
  Is_Active TINYINT(1) DEFAULT 1,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Category_Code VARCHAR(16) NULL
);

CREATE TABLE IF NOT EXISTS subcategory (
  Subcategory_ID INT AUTO_INCREMENT PRIMARY KEY,
  Parent_Category_ID INT NOT NULL,
  Subcategory_Name VARCHAR(255) NOT NULL,
  Description TEXT NULL,
  Is_Active TINYINT(1) DEFAULT 1,
  Created_At TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Subcategory_Code VARCHAR(16) NULL,
  CONSTRAINT fk_sub_parent FOREIGN KEY (Parent_Category_ID) REFERENCES parent_category(Parent_Category_ID)
);

-- Optional: seed from legacy category table if present
-- Parent rows
INSERT INTO parent_category (Parent_Category_Name, Description, Is_Active, Created_At)
SELECT c.Category_Name, c.Description, COALESCE(c.Is_Active, 1), COALESCE(c.Created_At, NOW())
FROM category c
LEFT JOIN parent_category p
  ON p.Parent_Category_Name = c.Category_Name
WHERE c.Parent_Category_ID IS NULL
  AND p.Parent_Category_ID IS NULL;

-- Subcategory rows
INSERT INTO subcategory (Parent_Category_ID, Subcategory_Name, Description, Is_Active, Created_At)
SELECT p.Parent_Category_ID, c.Category_Name, c.Description, COALESCE(c.Is_Active, 1), COALESCE(c.Created_At, NOW())
FROM category c
JOIN parent_category p
  ON p.Parent_Category_Name = (
    SELECT c2.Category_Name FROM category c2 WHERE c2.Category_ID = c.Parent_Category_ID LIMIT 1
  )
LEFT JOIN subcategory s
  ON s.Subcategory_Name = c.Category_Name
  AND s.Parent_Category_ID = p.Parent_Category_ID
WHERE c.Parent_Category_ID IS NOT NULL
  AND s.Subcategory_ID IS NULL;

-- Ensure code columns filled (simple backfill)
UPDATE parent_category
SET Category_Code = CONCAT('Pcat', LPAD(Parent_Category_ID, 3, '0'))
WHERE Category_Code IS NULL;

UPDATE subcategory
SET Subcategory_Code = CONCAT('Scat', LPAD(Subcategory_ID, 3, '0'))
WHERE Subcategory_Code IS NULL;


