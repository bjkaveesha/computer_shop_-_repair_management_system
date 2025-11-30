-- Basic ERD Dummy Data for Computer Shop Management System
-- This script adds essential sample data to test the system

USE phpmyadmin;

-- Insert basic admin data
INSERT IGNORE INTO admin (Admin_Name, Username, Password, Email, Phone, Address) VALUES
('John Smith', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@computershop.com', '555-0101', '123 Admin Street');

-- Insert basic customer data
INSERT IGNORE INTO customer (Name, Address, Contact_number, email, NIC, UserName, Password) VALUES
('Alice Brown', '123 Main Street, City', '555-1001', 'alice@email.com', '1234567890', 'alice_brown', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Bob Davis', '456 Oak Avenue, Town', '555-1002', 'bob@email.com', '2345678901', 'bob_davis', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Carol White', '789 Pine Road, Village', '555-1003', 'carol@email.com', '3456789012', 'carol_white', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Insert basic technician data
INSERT IGNORE INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, Username, Password, Hire_Date, Salary, Is_Active) VALUES
('Alex Rodriguez', '555-2001', 'T001234567', '101 Tech Street, City', 'alex@computershop.com', 'Senior Technician', 'alex_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2020-01-15', 45000.00, 1),
('Maria Garcia', '555-2002', 'T002345678', '202 Repair Avenue, Town', 'maria@computershop.com', 'Hardware Specialist', 'maria_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2021-03-20', 42000.00, 1);

-- Insert basic category data
INSERT IGNORE INTO category (Category_Name, Description, Parent_Category_ID, Is_Active) VALUES
('Computers', 'Desktop and laptop computers', NULL, 1),
('Laptops', 'Portable computers', 1, 1),
('Desktops', 'Desktop computers', 1, 1),
('Components', 'Computer parts and components', NULL, 1),
('Processors', 'CPU processors', 4, 1),
('Memory', 'RAM modules', 4, 1),
('Storage', 'Hard drives and SSDs', 4, 1),
('Graphics', 'Graphics cards', 4, 1),
('Accessories', 'Computer accessories', NULL, 1),
('Keyboards', 'Computer keyboards', 9, 1),
('Mice', 'Computer mice', 9, 1),
('Monitors', 'Computer monitors', 9, 1);

-- Insert basic product data
INSERT IGNORE INTO product (Product_Name, Quantity, Brand, Price, Description, Amount, Category_Id, SKU, Cost_Price, Min_Stock_Level, Image_URL, Is_Active) VALUES
('Dell XPS 13', 15, 'Dell', 1299.99, 'High-performance ultrabook with 13-inch display', 1299.99, 2, 'LAP001', 999.99, 5, '/images/dell-xps13.jpg', 1),
('MacBook Pro 16"', 8, 'Apple', 2499.99, 'Professional laptop with M2 chip', 2499.99, 2, 'LAP002', 1999.99, 3, '/images/macbook-pro16.jpg', 1),
('HP Pavilion 15', 25, 'HP', 699.99, 'Budget-friendly laptop for everyday use', 699.99, 2, 'LAP003', 499.99, 10, '/images/hp-pavilion15.jpg', 1),
('Intel Core i7-12700K', 30, 'Intel', 399.99, '12th generation Intel processor', 399.99, 5, 'CPU001', 299.99, 10, '/images/intel-i7.jpg', 1),
('AMD Ryzen 7 5800X', 25, 'AMD', 349.99, 'High-performance AMD processor', 349.99, 5, 'CPU002', 249.99, 8, '/images/amd-ryzen7.jpg', 1),
('Corsair Vengeance 16GB DDR4', 50, 'Corsair', 89.99, '16GB DDR4 RAM module', 89.99, 6, 'RAM001', 59.99, 20, '/images/corsair-16gb.jpg', 1),
('Samsung 980 PRO 1TB SSD', 35, 'Samsung', 199.99, 'High-speed NVMe SSD', 199.99, 7, 'SSD001', 149.99, 15, '/images/samsung-980pro.jpg', 1),
('NVIDIA RTX 3080', 8, 'NVIDIA', 699.99, 'High-end gaming graphics card', 699.99, 8, 'GPU001', 499.99, 3, '/images/rtx-3080.jpg', 1),
('Logitech MX Master 3', 30, 'Logitech', 99.99, 'Premium wireless mouse', 99.99, 11, 'MOU001', 69.99, 15, '/images/logitech-mx3.jpg', 1),
('Dell UltraSharp 27" Monitor', 15, 'Dell', 399.99, '4K professional monitor', 399.99, 12, 'MON001', 299.99, 5, '/images/dell-ultrasharp27.jpg', 1);

-- Insert basic stock data
INSERT IGNORE INTO stock (Stock_Code, Product_Id, Stock_Quantity, Quantity, Price, Description, Amount) VALUES
('STK001', 1, 15, 15, 1299.99, 'Dell XPS 13 Stock', 19499.85),
('STK002', 2, 8, 8, 2499.99, 'MacBook Pro 16" Stock', 19999.92),
('STK003', 3, 25, 25, 699.99, 'HP Pavilion 15 Stock', 17499.75),
('STK004', 4, 30, 30, 399.99, 'Intel Core i7-12700K Stock', 11999.70),
('STK005', 5, 25, 25, 349.99, 'AMD Ryzen 7 5800X Stock', 8749.75),
('STK006', 6, 50, 50, 89.99, 'Corsair Vengeance 16GB DDR4 Stock', 4499.50),
('STK007', 7, 35, 35, 199.99, 'Samsung 980 PRO 1TB SSD Stock', 6999.65),
('STK008', 8, 8, 8, 699.99, 'NVIDIA RTX 3080 Stock', 5599.92),
('STK009', 9, 30, 30, 99.99, 'Logitech MX Master 3 Stock', 2999.70),
('STK010', 10, 15, 15, 399.99, 'Dell UltraSharp 27" Monitor Stock', 5999.85);

-- Insert basic order data
INSERT IGNORE INTO `order` (custome_id, Product_Id, order_date, order_status, Total_amount, Product_Name, Quantity, Shipping_Address, Billing_Address, Payment_Method, Payment_Status, Notes) VALUES
(1, 1, '2024-01-15 10:30:00', 'delivered', 1299.99, 'Dell XPS 13', 1, '123 Main Street, City', '123 Main Street, City', 'Credit Card', 'paid', 'Customer requested express delivery'),
(2, 3, '2024-01-16 14:20:00', 'processing', 699.99, 'HP Pavilion 15', 1, '456 Oak Avenue, Town', '456 Oak Avenue, Town', 'PayPal', 'paid', 'Standard delivery'),
(3, 4, '2024-01-17 09:15:00', 'shipped', 399.99, 'Intel Core i7-12700K', 1, '789 Pine Road, Village', '789 Pine Road, Village', 'Credit Card', 'paid', 'Component for custom build'),
(1, 6, '2024-01-19 11:30:00', 'delivered', 89.99, 'Corsair Vengeance 16GB DDR4', 2, '123 Main Street, City', '123 Main Street, City', 'Credit Card', 'paid', 'RAM upgrade for existing system'),
(2, 7, '2024-01-20 13:15:00', 'confirmed', 199.99, 'Samsung 980 PRO 1TB SSD', 1, '456 Oak Avenue, Town', '456 Oak Avenue, Town', 'Credit Card', 'paid', 'Storage upgrade');

-- Insert basic repair order data
INSERT IGNORE INTO repair_order (Customer_ID, Technician_id, Device_Name, Device_Serial_No, Repair_Status, Warranty_Period, Repair_Description, Status_Update, Estimated_Cost, Actual_Cost) VALUES
(1, 1, 'Dell Inspiron 15', 'DL123456789', 'completed', 90, 'Screen replacement and keyboard repair', 'Repair completed successfully. Device tested and working properly.', 250.00, 245.00),
(2, 2, 'HP Pavilion 14', 'HP987654321', 'in_progress', 60, 'Motherboard replacement due to power issues', 'Motherboard ordered. Waiting for part delivery.', 400.00, NULL),
(3, 1, 'Lenovo ThinkPad E15', 'LN456789123', 'pending', 30, 'Battery replacement and system optimization', 'Diagnosis completed. Battery replacement scheduled.', 120.00, NULL);

COMMIT;







































