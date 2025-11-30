-- Customer feedback table as per provided schema
CREATE TABLE IF NOT EXISTS feedback (
  Feedback_ID INT AUTO_INCREMENT PRIMARY KEY,
  Product_Id INT NOT NULL,
  Customer_ID INT NOT NULL,
  Item_Name VARCHAR(255) NULL,
  Review TEXT NULL,
  Rating TINYINT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
  Is_Approved TINYINT(1) DEFAULT 0,
  Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedback_product FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_customer FOREIGN KEY (Customer_ID) REFERENCES customer(customer_Id) ON DELETE CASCADE,
  INDEX idx_feedback_product (Product_Id),
  INDEX idx_feedback_customer (Customer_ID)
);


