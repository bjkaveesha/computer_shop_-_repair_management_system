-- ============================================================
-- COMPLETE COMPUTER SHOP MANAGEMENT SYSTEM DATABASE SETUP
-- ============================================================
-- This script creates the entire database with all tables
-- Run this in phpMyAdmin or MySQL Workbench
-- ============================================================

-- Database: Computer_shop
USE Computer_shop;

-- ============================================================
-- STEP 1: CREATE ALL CORE TABLES
-- ============================================================

-- Admin table
CREATE TABLE IF NOT EXISTS admin (
    Admin_ID INT PRIMARY KEY AUTO_INCREMENT,
    Admin_Name VARCHAR(255) NOT NULL,
    Username VARCHAR(100) UNIQUE NOT NULL,
    Password VARCHAR(255) NOT NULL,
    Email VARCHAR(255) UNIQUE,
    Phone VARCHAR(20),
    Address TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Customer table
CREATE TABLE IF NOT EXISTS customer (
    customer_Id INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(255) NOT NULL,
    Address TEXT,
    Contact_number VARCHAR(20),
    email VARCHAR(255) UNIQUE,
    NIC VARCHAR(20) UNIQUE,
    UserName VARCHAR(100) UNIQUE,
    Password VARCHAR(255),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Technician table
CREATE TABLE IF NOT EXISTS technician (
    Technician_Id INT PRIMARY KEY AUTO_INCREMENT,
    Technician_Name VARCHAR(255) NOT NULL,
    Contact_Number VARCHAR(20),
    NIC VARCHAR(20) UNIQUE,
    Address TEXT,
    Email_Address VARCHAR(255) UNIQUE,
    Job_Role VARCHAR(100),
    Username VARCHAR(100) UNIQUE,
    Password VARCHAR(255),
    Hire_Date DATE,
    Salary DECIMAL(10,2),
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Category table (with Category_Code column)
CREATE TABLE IF NOT EXISTS category (
    Category_ID INT PRIMARY KEY AUTO_INCREMENT,
    Category_Code VARCHAR(20) UNIQUE,
    Category_Name VARCHAR(255) NOT NULL,
    Description TEXT,
    Parent_Category_ID INT,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Parent_Category_ID) REFERENCES category(Category_ID) ON DELETE SET NULL
);

-- Product table (with Product_Code column)
CREATE TABLE IF NOT EXISTS product (
    Product_Id INT PRIMARY KEY AUTO_INCREMENT,
    Product_Code VARCHAR(20) UNIQUE,
    Product_Name VARCHAR(255) NOT NULL,
    Quantity INT DEFAULT 0,
    Brand VARCHAR(100),
    Price DECIMAL(10,2) NOT NULL,
    Description TEXT,
    Amount DECIMAL(10,2),
    Category_Id INT,
    SKU VARCHAR(100) UNIQUE,
    Cost_Price DECIMAL(10,2),
    Min_Stock_Level INT DEFAULT 5,
    Image_URL VARCHAR(500),
    Warranty_Year INT,
    Warranty_Month INT,
    Warranty_Details TEXT,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Category_Id) REFERENCES category(Category_ID) ON DELETE SET NULL
);

-- Stock table
CREATE TABLE IF NOT EXISTS stock (
    Stock_Code VARCHAR(50) PRIMARY KEY,
    Product_Id INT,
    Stock_Quantity INT DEFAULT 0,
    Quantity INT DEFAULT 0,
    Price DECIMAL(10,2),
    Description TEXT,
    Amount DECIMAL(10,2),
    Last_Updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE CASCADE
);

-- ============================================================
-- STEP 2: CREATE ORDER MANAGEMENT TABLES
-- ============================================================

-- Order table
CREATE TABLE IF NOT EXISTS `order` (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    custome_id INT,
    Product_Id INT,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    order_status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    Total_amount DECIMAL(10,2) NOT NULL,
    Product_Name VARCHAR(255),
    Quantity INT DEFAULT 1,
    Shipping_Address TEXT,
    Billing_Address TEXT,
    Payment_Method VARCHAR(50),
    Payment_Status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (custome_id) REFERENCES customer(customer_Id) ON DELETE CASCADE,
    FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE SET NULL
);

-- OrderDetails table
CREATE TABLE IF NOT EXISTS orderdetails (
    orderDetail_id INT PRIMARY KEY AUTO_INCREMENT,
    Product_Id INT,
    Order_Id INT,
    Unit_price DECIMAL(10,2) NOT NULL,
    Quantity INT NOT NULL,
    Total_Price DECIMAL(10,2) NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE CASCADE,
    FOREIGN KEY (Order_Id) REFERENCES `order`(order_id) ON DELETE CASCADE
);

-- ============================================================
-- STEP 3: CREATE REPAIR & APPOINTMENT TABLES
-- ============================================================

-- Appointment table
CREATE TABLE IF NOT EXISTS appointment (
    Appointment_id INT PRIMARY KEY AUTO_INCREMENT,
    Customer_Id INT,
    Customer_Name VARCHAR(255),
    Contact_Number VARCHAR(20),
    NIC VARCHAR(20),
    Address TEXT,
    Email_Address VARCHAR(255),
    Reason_Description TEXT,
    Appointment_Date DATE NOT NULL,
    Appointment_Time TIME,
    Status ENUM('scheduled', 'in_progress', 'completed', 'cancelled') DEFAULT 'scheduled',
    Admin_Checked_By INT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Customer_Id) REFERENCES customer(customer_Id) ON DELETE CASCADE,
    FOREIGN KEY (Admin_Checked_By) REFERENCES admin(Admin_ID) ON DELETE SET NULL
);

-- Repair_Order table
CREATE TABLE IF NOT EXISTS repair_order (
    Repair_Order_ID INT PRIMARY KEY AUTO_INCREMENT,
    Customer_ID INT,
    Technician_id INT,
    Device_Name VARCHAR(255),
    Device_Serial_No VARCHAR(100),
    Repair_Status ENUM('pending', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
    Warranty_Period INT,
    Repair_Description TEXT,
    Status_Update TEXT,
    Estimated_Cost DECIMAL(10,2),
    Actual_Cost DECIMAL(10,2),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Customer_ID) REFERENCES customer(customer_Id) ON DELETE CASCADE,
    FOREIGN KEY (Technician_id) REFERENCES technician(Technician_Id) ON DELETE SET NULL
);

-- Repair_Item table
CREATE TABLE IF NOT EXISTS repair_item (
    Repair_Item_ID INT PRIMARY KEY AUTO_INCREMENT,
    Repair_Order_ID INT,
    Product_Id INT,
    Quantity_Used INT NOT NULL,
    Cost DECIMAL(10,2) NOT NULL,
    Total_Cost DECIMAL(10,2) NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Repair_Order_ID) REFERENCES repair_order(Repair_Order_ID) ON DELETE CASCADE,
    FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE CASCADE
);

-- ============================================================
-- STEP 4: CREATE PAYMENT & FINANCIAL TABLES
-- ============================================================

-- Payment table
CREATE TABLE IF NOT EXISTS payment (
    Payment_Id INT PRIMARY KEY AUTO_INCREMENT,
    Payment_Type ENUM('cash', 'credit_card', 'debit_card', 'bank_transfer', 'online') NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    Payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    Payment_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Transaction_Reference VARCHAR(100),
    Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Receipt table
CREATE TABLE IF NOT EXISTS receipt (
    Receipt_Number VARCHAR(50) PRIMARY KEY,
    Amount DECIMAL(10,2) NOT NULL,
    Amount_Paid DECIMAL(10,2) NOT NULL,
    Balance DECIMAL(10,2) NOT NULL,
    Receipt_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Payment_Method VARCHAR(50),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Repair_Payment table
CREATE TABLE IF NOT EXISTS repair_payment (
    Repair_Payment_Id INT PRIMARY KEY AUTO_INCREMENT,
    Repair_Order_ID INT,
    Payment_Type ENUM('cash', 'credit_card', 'debit_card', 'bank_transfer', 'online') NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    Payment_Status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    Payment_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Transaction_Reference VARCHAR(100),
    Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Repair_Order_ID) REFERENCES repair_order(Repair_Order_ID) ON DELETE CASCADE
);

-- ============================================================
-- STEP 5: CREATE DELIVERY & INVOICE TABLES
-- ============================================================

-- Invoice table (needed before deliver table due to foreign key)
CREATE TABLE IF NOT EXISTS invoice (
    Invoice_Id INT PRIMARY KEY AUTO_INCREMENT,
    Order_Id INT,
    Stock_Code VARCHAR(50),
    Invoice_Date DATE NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    Warranty_Details TEXT,
    Product_Id INT,
    Quantity INT,
    Tax_Amount DECIMAL(10,2) DEFAULT 0,
    Total_Amount DECIMAL(10,2) NOT NULL,
    Status ENUM('draft', 'sent', 'paid', 'overdue', 'cancelled') DEFAULT 'draft',
    Due_Date DATE,
    Payment_Date DATE,
    Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Order_Id) REFERENCES `order`(order_id) ON DELETE CASCADE,
    FOREIGN KEY (Stock_Code) REFERENCES stock(Stock_Code) ON DELETE SET NULL,
    FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE SET NULL
);

-- Deliver table
CREATE TABLE IF NOT EXISTS deliver (
    Deliver_Id INT PRIMARY KEY AUTO_INCREMENT,
    Order_Id INT,
    Invoice_Id INT,
    Deliver_Date DATE,
    Deliver_Address TEXT,
    Customer_Contact_No VARCHAR(20),
    Deliver_Status ENUM('pending', 'in_transit', 'delivered', 'failed') DEFAULT 'pending',
    Tracking_Number VARCHAR(100),
    Delivery_Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Order_Id) REFERENCES `order`(order_id) ON DELETE CASCADE,
    FOREIGN KEY (Invoice_Id) REFERENCES invoice(Invoice_Id) ON DELETE CASCADE
);

-- ============================================================
-- STEP 6: CREATE FEEDBACK TABLE
-- ============================================================

-- Feedback table
CREATE TABLE IF NOT EXISTS feedback (
    Feedback_ID INT PRIMARY KEY AUTO_INCREMENT,
    Product_Id INT,
    Customer_ID INT,
    Item_Name VARCHAR(255),
    Review TEXT NOT NULL,
    Rating INT CHECK (Rating >= 1 AND Rating <= 5),
    Is_Approved BOOLEAN DEFAULT FALSE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Product_Id) REFERENCES product(Product_Id) ON DELETE CASCADE,
    FOREIGN KEY (Customer_ID) REFERENCES customer(customer_Id) ON DELETE CASCADE
);

-- ============================================================
-- STEP 7: CREATE RELATIONSHIP TABLES
-- ============================================================

-- Admin-Technician relationship
CREATE TABLE IF NOT EXISTS admin_technician (
    Admin_ID INT,
    Technician_Id INT,
    Assigned_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Admin_ID, Technician_Id),
    FOREIGN KEY (Admin_ID) REFERENCES admin(Admin_ID) ON DELETE CASCADE,
    FOREIGN KEY (Technician_Id) REFERENCES technician(Technician_Id) ON DELETE CASCADE
);

-- ============================================================
-- STEP 8: ADD CODE COLUMNS IF THEY DON'T EXIST
-- ============================================================

-- Add Category_Code column if missing
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'category' 
  AND COLUMN_NAME = 'Category_Code';

SET @sql = IF(@col_exists = 0,
    'ALTER TABLE category ADD COLUMN Category_Code VARCHAR(20) UNIQUE AFTER Category_ID',
    'SELECT "Category_Code column already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add Product_Code column if missing
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'product' 
  AND COLUMN_NAME = 'Product_Code';

SET @sql = IF(@col_exists = 0,
    'ALTER TABLE product ADD COLUMN Product_Code VARCHAR(20) UNIQUE AFTER Product_Id',
    'SELECT "Product_Code column already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ============================================================
-- STEP 9: GENERATE CODES FOR EXISTING RECORDS
-- ============================================================

-- Generate Category_Code for existing categories
UPDATE category 
SET Category_Code = CONCAT('cat', LPAD(Category_ID, 3, '0'))
WHERE Category_Code IS NULL OR Category_Code = '';

-- Generate Product_Code for existing products
UPDATE product 
SET Product_Code = CONCAT('prd', LPAD(Product_Id, 3, '0'))
WHERE Product_Code IS NULL OR Product_Code = '';

-- ============================================================
-- STEP 10: CREATE INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_customer_email ON customer(email);
CREATE INDEX IF NOT EXISTS idx_customer_nic ON customer(NIC);
CREATE INDEX IF NOT EXISTS idx_customer_username ON customer(UserName);

CREATE INDEX IF NOT EXISTS idx_product_category ON product(Category_Id);
CREATE INDEX IF NOT EXISTS idx_product_sku ON product(SKU);
CREATE INDEX IF NOT EXISTS idx_product_name ON product(Product_Name);

CREATE INDEX IF NOT EXISTS idx_order_customer ON `order`(custome_id);
CREATE INDEX IF NOT EXISTS idx_order_date ON `order`(order_date);
CREATE INDEX IF NOT EXISTS idx_order_status ON `order`(order_status);

CREATE INDEX IF NOT EXISTS idx_repair_customer ON repair_order(Customer_ID);
CREATE INDEX IF NOT EXISTS idx_repair_technician ON repair_order(Technician_id);
CREATE INDEX IF NOT EXISTS idx_repair_status ON repair_order(Repair_Status);

CREATE INDEX IF NOT EXISTS idx_appointment_customer ON appointment(Customer_Id);
CREATE INDEX IF NOT EXISTS idx_appointment_date ON appointment(Appointment_Date);

-- ============================================================
-- STEP 11: INSERT BASIC DATA (Optional)
-- ============================================================

-- Insert default admin (only if doesn't exist)
INSERT IGNORE INTO admin (Admin_Name, Username, Password, Email) VALUES 
('System Administrator', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@computershop.com');

-- Insert default categories (only if doesn't exist)
INSERT IGNORE INTO category (Category_Name, Description) VALUES 
('Laptops', 'Portable computers and notebooks'),
('Desktops', 'Desktop computers and workstations'),
('Components', 'Computer components and parts'),
('Accessories', 'Computer accessories and peripherals'),
('Software', 'Software and applications'),
('Repair Services', 'Computer repair and maintenance services');

-- Generate codes for newly inserted categories
UPDATE category 
SET Category_Code = CONCAT('cat', LPAD(Category_ID, 3, '0'))
WHERE Category_Code IS NULL OR Category_Code = '';

-- ============================================================
-- COMPLETE!
-- ============================================================
-- All tables have been created successfully
-- Category_Code and Product_Code columns added
-- Basic indexes created for performance
-- Default admin and categories inserted
-- ============================================================

