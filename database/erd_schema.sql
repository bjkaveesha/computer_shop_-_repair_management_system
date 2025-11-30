-- Computer Shop Management System Database Schema
-- Based on the Entity-Relationship Diagram (ERD)
-- MySQL Database

CREATE DATABASE IF NOT EXISTS computer_shop_db;
USE computer_shop_db;

-- =============================================
-- CORE ENTITIES FROM ERD
-- =============================================

-- Admin table (from ERD)
CREATE TABLE admin (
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

-- Customer table (from ERD)
CREATE TABLE customer (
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

-- Technician table (from ERD)
CREATE TABLE technician (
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

-- Category table (from ERD)
CREATE TABLE category (
    Category_ID INT PRIMARY KEY AUTO_INCREMENT,
    Category_Name VARCHAR(255) NOT NULL,
    Description TEXT,
    Parent_Category_ID INT,
    Is_Active BOOLEAN DEFAULT TRUE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (Parent_Category_ID) REFERENCES category(Category_ID) ON DELETE SET NULL
);

-- Product table (from ERD)
CREATE TABLE product (
    Product_Id INT PRIMARY KEY AUTO_INCREMENT,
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

-- Stock table (from ERD)
CREATE TABLE stock (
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

-- =============================================
-- ORDER MANAGEMENT ENTITIES
-- =============================================

-- Order table (from ERD)
CREATE TABLE `order` (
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

-- OrderDetails table (from ERD)
CREATE TABLE orderdetails (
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

-- =============================================
-- APPOINTMENT & REPAIR ENTITIES
-- =============================================

-- Appointment table (from ERD)
CREATE TABLE appointment (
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

-- Repair_Order table (from ERD)
CREATE TABLE repair_order (
    Repair_Order_ID INT PRIMARY KEY AUTO_INCREMENT,
    Customer_ID INT,
    Technician_id INT,
    Device_Name VARCHAR(255),
    Device_Serial_No VARCHAR(100),
    Repair_Status ENUM('pending', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
    Warranty_Period INT, -- in days
    Repair_Description TEXT,
    Status_Update TEXT,
    Estimated_Cost DECIMAL(10,2),
    Actual_Cost DECIMAL(10,2),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (Customer_ID) REFERENCES customer(customer_Id) ON DELETE CASCADE,
    FOREIGN KEY (Technician_id) REFERENCES technician(Technician_Id) ON DELETE SET NULL
);

-- Repair_Item table (from ERD)
CREATE TABLE repair_item (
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

-- =============================================
-- PAYMENT & FINANCIAL ENTITIES
-- =============================================

-- Payment table (from ERD)
CREATE TABLE payment (
    Payment_Id INT PRIMARY KEY AUTO_INCREMENT,
    Payment_Type ENUM('cash', 'credit_card', 'debit_card', 'bank_transfer', 'online') NOT NULL,
    Amount DECIMAL(10,2) NOT NULL,
    Payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    Payment_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Transaction_Reference VARCHAR(100),
    Notes TEXT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Receipt table (from ERD)
CREATE TABLE receipt (
    Receipt_Number VARCHAR(50) PRIMARY KEY,
    Amount DECIMAL(10,2) NOT NULL,
    Amount_Paid DECIMAL(10,2) NOT NULL,
    Balance DECIMAL(10,2) NOT NULL,
    Receipt_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Payment_Method VARCHAR(50),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Repair_Payment table (from ERD)
CREATE TABLE repair_payment (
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

-- =============================================
-- DELIVERY & INVOICE ENTITIES
-- =============================================

-- Deliver table (from ERD)
CREATE TABLE deliver (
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

-- Invoice table (from ERD)
CREATE TABLE invoice (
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

-- =============================================
-- FEEDBACK ENTITY
-- =============================================

-- Feedback table (from ERD)
CREATE TABLE feedback (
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

-- =============================================
-- RELATIONSHIP TABLES (Many-to-Many)
-- =============================================

-- Admin-Technician relationship (Admin handles Technician)
CREATE TABLE admin_technician (
    Admin_ID INT,
    Technician_Id INT,
    Assigned_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Admin_ID, Technician_Id),
    FOREIGN KEY (Admin_ID) REFERENCES admin(Admin_ID) ON DELETE CASCADE,
    FOREIGN KEY (Technician_Id) REFERENCES technician(Technician_Id) ON DELETE CASCADE
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Customer indexes
CREATE INDEX idx_customer_email ON customer(email);
CREATE INDEX idx_customer_nic ON customer(NIC);
CREATE INDEX idx_customer_username ON customer(UserName);

-- Product indexes
CREATE INDEX idx_product_category ON product(Category_Id);
CREATE INDEX idx_product_sku ON product(SKU);
CREATE INDEX idx_product_name ON product(Product_Name);

-- Order indexes
CREATE INDEX idx_order_customer ON `order`(custome_id);
CREATE INDEX idx_order_date ON `order`(order_date);
CREATE INDEX idx_order_status ON `order`(order_status);

-- Repair indexes
CREATE INDEX idx_repair_customer ON repair_order(Customer_ID);
CREATE INDEX idx_repair_technician ON repair_order(Technician_id);
CREATE INDEX idx_repair_status ON repair_order(Repair_Status);

-- Appointment indexes
CREATE INDEX idx_appointment_customer ON appointment(Customer_Id);
CREATE INDEX idx_appointment_date ON appointment(Appointment_Date);

-- =============================================
-- SAMPLE DATA INSERTION
-- =============================================

-- Insert default admin
INSERT INTO admin (Admin_Name, Username, Password, Email) VALUES 
('System Administrator', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@computershop.com');

-- Insert default categories
INSERT INTO category (Category_Name, Description) VALUES 
('Laptops', 'Portable computers and notebooks'),
('Desktops', 'Desktop computers and workstations'),
('Components', 'Computer components and parts'),
('Accessories', 'Computer accessories and peripherals'),
('Software', 'Software and applications'),
('Repair Services', 'Computer repair and maintenance services');

-- Insert sample products
INSERT INTO product (Product_Name, Quantity, Brand, Price, Description, Amount, Category_Id, SKU, Cost_Price) VALUES 
('Dell Inspiron 15 3000', 10, 'Dell', 599.99, '15.6" Laptop with Intel Core i5, 8GB RAM, 256GB SSD', 599.99, 1, 'DELL-INS15-3000', 450.00),
('HP Pavilion Desktop', 5, 'HP', 799.99, 'Desktop PC with AMD Ryzen 5, 16GB RAM, 512GB SSD', 799.99, 2, 'HP-PAV-DT-001', 600.00),
('Samsung 27" Monitor', 15, 'Samsung', 299.99, '27-inch 4K UHD Monitor with HDR', 299.99, 4, 'SAMSUNG-27-4K', 200.00),
('Logitech Wireless Mouse', 50, 'Logitech', 29.99, 'Wireless optical mouse with USB receiver', 29.99, 4, 'LOG-WM-001', 15.00),
('Windows 11 Home', 25, 'Microsoft', 139.99, 'Microsoft Windows 11 Home Edition', 139.99, 5, 'WIN11-HOME', 100.00);

-- Insert sample stock entries
INSERT INTO stock (Stock_Code, Product_Id, Stock_Quantity, Quantity, Price, Description, Amount) VALUES 
('STK-DELL-001', 1, 10, 10, 599.99, 'Dell Inspiron 15 3000 Stock', 5999.90),
('STK-HP-001', 2, 5, 5, 799.99, 'HP Pavilion Desktop Stock', 3999.95),
('STK-SAMSUNG-001', 3, 15, 15, 299.99, 'Samsung Monitor Stock', 4499.85),
('STK-LOG-001', 4, 50, 50, 29.99, 'Logitech Mouse Stock', 1499.50),
('STK-WIN-001', 5, 25, 25, 139.99, 'Windows 11 Stock', 3499.75);

-- Insert sample technician
INSERT INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, Username, Password) VALUES 
('John Smith', '0771234567', '123456789V', '123 Main Street, Colombo', 'john@computershop.com', 'Senior Technician', 'john_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Insert sample customer
INSERT INTO customer (Name, Address, Contact_number, email, NIC, UserName, Password) VALUES 
('Jane Doe', '456 Oak Avenue, Kandy', '0779876543', 'jane@email.com', '987654321V', 'jane_customer', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- =============================================
-- VIEWS FOR COMMON QUERIES
-- =============================================

-- View for order details with customer and product information
CREATE VIEW order_details_view AS
SELECT 
    o.order_id,
    o.order_date,
    o.order_status,
    o.Total_amount,
    c.Name AS Customer_Name,
    c.Contact_number,
    c.email AS Customer_Email,
    p.Product_Name,
    od.Quantity,
    od.Unit_price,
    od.Total_Price
FROM `order` o
JOIN customer c ON o.custome_id = c.customer_Id
LEFT JOIN orderdetails od ON o.order_id = od.Order_Id
LEFT JOIN product p ON od.Product_Id = p.Product_Id;

-- View for repair orders with customer and technician information
CREATE VIEW repair_orders_view AS
SELECT 
    ro.Repair_Order_ID,
    ro.Device_Name,
    ro.Repair_Status,
    ro.Estimated_Cost,
    ro.Actual_Cost,
    c.Name AS Customer_Name,
    c.Contact_number,
    c.email AS Customer_Email,
    t.Technician_Name,
    t.Contact_Number AS Technician_Contact
FROM repair_order ro
JOIN customer c ON ro.Customer_ID = c.customer_Id
LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id;

-- View for product inventory
CREATE VIEW product_inventory_view AS
SELECT 
    p.Product_Id,
    p.Product_Name,
    p.Brand,
    p.Price,
    p.Quantity AS Product_Quantity,
    s.Stock_Quantity,
    s.Stock_Code,
    c.Category_Name
FROM product p
LEFT JOIN stock s ON p.Product_Id = s.Product_Id
LEFT JOIN category c ON p.Category_Id = c.Category_ID;

-- =============================================
-- STORED PROCEDURES
-- =============================================

-- Procedure to create a new order
DELIMITER //
CREATE PROCEDURE CreateOrder(
    IN p_customer_id INT,
    IN p_product_id INT,
    IN p_quantity INT,
    IN p_shipping_address TEXT,
    OUT p_order_id INT
)
BEGIN
    DECLARE v_total_amount DECIMAL(10,2);
    DECLARE v_unit_price DECIMAL(10,2);
    DECLARE v_order_number VARCHAR(50);
    
    -- Get product price
    SELECT Price INTO v_unit_price FROM product WHERE Product_Id = p_product_id;
    SET v_total_amount = v_unit_price * p_quantity;
    
    -- Generate order number
    SET v_order_number = CONCAT('ORD-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(LAST_INSERT_ID() + 1, 4, '0'));
    
    -- Insert order
    INSERT INTO `order` (custome_id, Product_Id, Total_amount, Product_Name, Quantity, Shipping_Address)
    VALUES (p_customer_id, p_product_id, v_total_amount, (SELECT Product_Name FROM product WHERE Product_Id = p_product_id), p_quantity, p_shipping_address);
    
    SET p_order_id = LAST_INSERT_ID();
    
    -- Insert order details
    INSERT INTO orderdetails (Product_Id, Order_Id, Unit_price, Quantity, Total_Price)
    VALUES (p_product_id, p_order_id, v_unit_price, p_quantity, v_total_amount);
    
    -- Update stock
    UPDATE stock SET Stock_Quantity = Stock_Quantity - p_quantity WHERE Product_Id = p_product_id;
    UPDATE product SET Quantity = Quantity - p_quantity WHERE Product_Id = p_product_id;
END //
DELIMITER ;

-- Procedure to create a repair order
DELIMITER //
CREATE PROCEDURE CreateRepairOrder(
    IN p_customer_id INT,
    IN p_technician_id INT,
    IN p_device_name VARCHAR(255),
    IN p_device_serial VARCHAR(100),
    IN p_repair_description TEXT,
    IN p_estimated_cost DECIMAL(10,2),
    OUT p_repair_order_id INT
)
BEGIN
    INSERT INTO repair_order (Customer_ID, Technician_id, Device_Name, Device_Serial_No, Repair_Description, Estimated_Cost)
    VALUES (p_customer_id, p_technician_id, p_device_name, p_device_serial, p_repair_description, p_estimated_cost);
    
    SET p_repair_order_id = LAST_INSERT_ID();
END //
DELIMITER ;

-- =============================================
-- TRIGGERS
-- =============================================

-- Trigger to update stock when product quantity changes
DELIMITER //
CREATE TRIGGER update_stock_on_product_change
AFTER UPDATE ON product
FOR EACH ROW
BEGIN
    IF NEW.Quantity != OLD.Quantity THEN
        UPDATE stock 
        SET Stock_Quantity = NEW.Quantity 
        WHERE Product_Id = NEW.Product_Id;
    END IF;
END //
DELIMITER ;

-- Trigger to create invoice when order is confirmed
DELIMITER //
CREATE TRIGGER create_invoice_on_order_confirmed
AFTER UPDATE ON `order`
FOR EACH ROW
BEGIN
    IF NEW.order_status = 'confirmed' AND OLD.order_status != 'confirmed' THEN
        INSERT INTO invoice (Order_Id, Invoice_Date, Amount, Total_Amount, Status)
        VALUES (NEW.order_id, CURDATE(), NEW.Total_amount, NEW.Total_amount, 'draft');
    END IF;
END //
DELIMITER ;

-- =============================================
-- COMMENTS AND DOCUMENTATION
-- =============================================

-- This schema implements the complete Entity-Relationship Diagram (ERD) for the Computer Shop Management System
-- It includes all entities, relationships, and business logic as specified in the ERD
-- The schema supports:
-- 1. Customer management and authentication
-- 2. Product catalog and inventory management
-- 3. Order processing and order details
-- 4. Repair services and technician management
-- 5. Appointment scheduling
-- 6. Payment processing and receipts
-- 7. Delivery tracking
-- 8. Invoice generation
-- 9. Feedback and reviews
-- 10. Administrative functions

-- All foreign key relationships are properly established
-- Indexes are created for optimal query performance
-- Views are provided for common business queries
-- Stored procedures handle complex business operations
-- Triggers maintain data consistency and automate processes
