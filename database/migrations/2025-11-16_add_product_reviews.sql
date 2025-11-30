-- Create table for product reviews if not exists
CREATE TABLE IF NOT EXISTS product_review (
  Review_ID INT AUTO_INCREMENT PRIMARY KEY,
  Product_Id INT NOT NULL,
  Customer_Id INT NOT NULL,
  Rating TINYINT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
  Comment TEXT NULL,
  Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_review_product FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE CASCADE,
  CONSTRAINT fk_review_customer FOREIGN KEY (Customer_Id) REFERENCES customer(customer_Id) ON DELETE CASCADE,
  INDEX idx_review_product (Product_Id),
  INDEX idx_review_customer (Customer_Id)
);


