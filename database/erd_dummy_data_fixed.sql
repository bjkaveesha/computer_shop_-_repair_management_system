-- ERD Dummy Data for Computer Shop Management System (Fixed Version)
-- This script adds comprehensive sample data to all ERD entities
-- Handles existing data by using INSERT IGNORE

USE phpmyadmin;

-- Insert Admin Data (ignore duplicates)
INSERT IGNORE INTO admin (Admin_Name, Username, Password, Email, Phone, Address) VALUES
('John Smith', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@computershop.com', '555-0101', '123 Admin Street'),
('Sarah Johnson', 'sarah_admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'sarah@computershop.com', '555-0102', '456 Management Ave'),
('Mike Wilson', 'mike_admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mike@computershop.com', '555-0103', '789 Executive Blvd');

-- Insert Customer Data (ignore duplicates)
INSERT IGNORE INTO customer (Name, Address, Contact_number, email, NIC, UserName, Password) VALUES
('Alice Brown', '123 Main Street, City', '555-1001', 'alice@email.com', '1234567890', 'alice_brown', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Bob Davis', '456 Oak Avenue, Town', '555-1002', 'bob@email.com', '2345678901', 'bob_davis', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Carol White', '789 Pine Road, Village', '555-1003', 'carol@email.com', '3456789012', 'carol_white', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('David Green', '321 Elm Street, City', '555-1004', 'david@email.com', '4567890123', 'david_green', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Emma Taylor', '654 Maple Drive, Town', '555-1005', 'emma@email.com', '5678901234', 'emma_taylor', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Frank Miller', '987 Cedar Lane, Village', '555-1006', 'frank@email.com', '6789012345', 'frank_miller', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Grace Lee', '147 Birch Street, City', '555-1007', 'grace@email.com', '7890123456', 'grace_lee', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Henry Clark', '258 Spruce Avenue, Town', '555-1008', 'henry@email.com', '8901234567', 'henry_clark', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Insert Technician Data (ignore duplicates)
INSERT IGNORE INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, Username, Password, Hire_Date, Salary, Is_Active) VALUES
('Alex Rodriguez', '555-2001', 'T001234567', '101 Tech Street, City', 'alex@computershop.com', 'Senior Technician', 'alex_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2020-01-15', 45000.00, 1),
('Maria Garcia', '555-2002', 'T002345678', '202 Repair Avenue, Town', 'maria@computershop.com', 'Hardware Specialist', 'maria_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2021-03-20', 42000.00, 1),
('James Wilson', '555-2003', 'T003456789', '303 Service Road, Village', 'james@computershop.com', 'Software Technician', 'james_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2019-06-10', 40000.00, 1),
('Lisa Anderson', '555-2004', 'T004567890', '404 Fix Lane, City', 'lisa@computershop.com', 'Laptop Specialist', 'lisa_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2022-02-14', 38000.00, 1),
('Tom Brown', '555-2005', 'T005678901', '505 Repair Street, Town', 'tom@computershop.com', 'Desktop Technician', 'tom_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2021-08-05', 36000.00, 1);

-- Insert Category Data (ignore duplicates)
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
('Monitors', 'Computer monitors', 9, 1),
('Software', 'Software products', NULL, 1),
('Operating Systems', 'OS software', 13, 1),
('Applications', 'Application software', 13, 1);

-- Insert Product Data (ignore duplicates)
INSERT IGNORE INTO product (Product_Name, Quantity, Brand, Price, Description, Amount, Category_Id, SKU, Cost_Price, Min_Stock_Level, Image_URL, Is_Active) VALUES
-- Laptops
('Dell XPS 13', 15, 'Dell', 1299.99, 'High-performance ultrabook with 13-inch display', 1299.99, 2, 'LAP001', 999.99, 5, '/images/dell-xps13.jpg', 1),
('MacBook Pro 16"', 8, 'Apple', 2499.99, 'Professional laptop with M2 chip', 2499.99, 2, 'LAP002', 1999.99, 3, '/images/macbook-pro16.jpg', 1),
('HP Pavilion 15', 25, 'HP', 699.99, 'Budget-friendly laptop for everyday use', 699.99, 2, 'LAP003', 499.99, 10, '/images/hp-pavilion15.jpg', 1),
('Lenovo ThinkPad X1', 12, 'Lenovo', 1599.99, 'Business laptop with excellent build quality', 1599.99, 2, 'LAP004', 1199.99, 5, '/images/lenovo-thinkpad.jpg', 1),

-- Desktops
('Dell OptiPlex 7090', 20, 'Dell', 899.99, 'Business desktop computer', 899.99, 3, 'DESK001', 649.99, 8, '/images/dell-optiplex.jpg', 1),
('HP EliteDesk 800', 18, 'HP', 1099.99, 'Professional desktop workstation', 1099.99, 3, 'DESK002', 799.99, 6, '/images/hp-elitedesk.jpg', 1),
('Custom Gaming PC', 5, 'Custom', 1999.99, 'High-performance gaming desktop', 1999.99, 3, 'DESK003', 1399.99, 2, '/images/gaming-pc.jpg', 1),

-- Processors
('Intel Core i7-12700K', 30, 'Intel', 399.99, '12th generation Intel processor', 399.99, 5, 'CPU001', 299.99, 10, '/images/intel-i7.jpg', 1),
('AMD Ryzen 7 5800X', 25, 'AMD', 349.99, 'High-performance AMD processor', 349.99, 5, 'CPU002', 249.99, 8, '/images/amd-ryzen7.jpg', 1),
('Intel Core i5-12400', 40, 'Intel', 199.99, 'Mid-range Intel processor', 199.99, 5, 'CPU003', 149.99, 15, '/images/intel-i5.jpg', 1),

-- Memory
('Corsair Vengeance 16GB DDR4', 50, 'Corsair', 89.99, '16GB DDR4 RAM module', 89.99, 6, 'RAM001', 59.99, 20, '/images/corsair-16gb.jpg', 1),
('G.Skill Trident Z 32GB DDR4', 20, 'G.Skill', 179.99, '32GB DDR4 RAM for enthusiasts', 179.99, 6, 'RAM002', 119.99, 10, '/images/gskill-32gb.jpg', 1),

-- Storage
('Samsung 980 PRO 1TB SSD', 35, 'Samsung', 199.99, 'High-speed NVMe SSD', 199.99, 7, 'SSD001', 149.99, 15, '/images/samsung-980pro.jpg', 1),
('WD Blue 2TB HDD', 45, 'Western Digital', 59.99, 'Reliable hard disk drive', 59.99, 7, 'HDD001', 39.99, 25, '/images/wd-blue-2tb.jpg', 1),

-- Graphics Cards
('NVIDIA RTX 3080', 8, 'NVIDIA', 699.99, 'High-end gaming graphics card', 699.99, 8, 'GPU001', 499.99, 3, '/images/rtx-3080.jpg', 1),
('AMD RX 6700 XT', 12, 'AMD', 479.99, 'Mid-range gaming graphics card', 479.99, 8, 'GPU002', 349.99, 5, '/images/rx-6700xt.jpg', 1),

-- Accessories
('Logitech MX Master 3', 30, 'Logitech', 99.99, 'Premium wireless mouse', 99.99, 11, 'MOU001', 69.99, 15, '/images/logitech-mx3.jpg', 1),
('Corsair K95 RGB Keyboard', 20, 'Corsair', 199.99, 'Mechanical gaming keyboard', 199.99, 10, 'KEY001', 149.99, 8, '/images/corsair-k95.jpg', 1),
('Dell UltraSharp 27" Monitor', 15, 'Dell', 399.99, '4K professional monitor', 399.99, 12, 'MON001', 299.99, 5, '/images/dell-ultrasharp27.jpg', 1);

-- Insert Stock Data (ignore duplicates) - Using correct column names
INSERT IGNORE INTO stock (Stock_Code, Product_Id, Stock_Quantity, Quantity, Price, Description, Amount) VALUES
('STK001', 1, 15, 15, 1299.99, 'Dell XPS 13 Stock', 19499.85),
('STK002', 2, 8, 8, 2499.99, 'MacBook Pro 16" Stock', 19999.92),
('STK003', 3, 25, 25, 699.99, 'HP Pavilion 15 Stock', 17499.75),
('STK004', 4, 12, 12, 1599.99, 'Lenovo ThinkPad X1 Stock', 19199.88),
('STK005', 5, 20, 20, 899.99, 'Dell OptiPlex 7090 Stock', 17999.80),
('STK006', 6, 18, 18, 1099.99, 'HP EliteDesk 800 Stock', 19799.82),
('STK007', 7, 5, 5, 1999.99, 'Custom Gaming PC Stock', 9999.95),
('STK008', 8, 30, 30, 399.99, 'Intel Core i7-12700K Stock', 11999.70),
('STK009', 9, 25, 25, 349.99, 'AMD Ryzen 7 5800X Stock', 8749.75),
('STK010', 10, 40, 40, 199.99, 'Intel Core i5-12400 Stock', 7999.60),
('STK011', 11, 50, 50, 89.99, 'Corsair Vengeance 16GB DDR4 Stock', 4499.50),
('STK012', 12, 20, 20, 179.99, 'G.Skill Trident Z 32GB DDR4 Stock', 3599.80),
('STK013', 13, 35, 35, 199.99, 'Samsung 980 PRO 1TB SSD Stock', 6999.65),
('STK014', 14, 45, 45, 59.99, 'WD Blue 2TB HDD Stock', 2699.55),
('STK015', 15, 8, 8, 699.99, 'NVIDIA RTX 3080 Stock', 5599.92),
('STK016', 16, 12, 12, 479.99, 'AMD RX 6700 XT Stock', 5759.88),
('STK017', 17, 30, 30, 99.99, 'Logitech MX Master 3 Stock', 2999.70),
('STK018', 18, 20, 20, 199.99, 'Corsair K95 RGB Keyboard Stock', 3999.80),
('STK019', 19, 15, 15, 399.99, 'Dell UltraSharp 27" Monitor Stock', 5999.85);

-- Insert Order Data (ignore duplicates)
INSERT IGNORE INTO `order` (custome_id, Product_Id, order_date, order_status, Total_amount, Product_Name, Quantity, Shipping_Address, Billing_Address, Payment_Method, Payment_Status, Notes) VALUES
(1, 1, '2024-01-15 10:30:00', 'delivered', 1299.99, 'Dell XPS 13', 1, '123 Main Street, City', '123 Main Street, City', 'Credit Card', 'paid', 'Customer requested express delivery'),
(2, 3, '2024-01-16 14:20:00', 'processing', 699.99, 'HP Pavilion 15', 1, '456 Oak Avenue, Town', '456 Oak Avenue, Town', 'PayPal', 'paid', 'Standard delivery'),
(3, 8, '2024-01-17 09:15:00', 'shipped', 399.99, 'Intel Core i7-12700K', 1, '789 Pine Road, Village', '789 Pine Road, Village', 'Credit Card', 'paid', 'Component for custom build'),
(4, 2, '2024-01-18 16:45:00', 'pending', 2499.99, 'MacBook Pro 16"', 1, '321 Elm Street, City', '321 Elm Street, City', 'Bank Transfer', 'pending', 'High-value order - verification required'),
(5, 11, '2024-01-19 11:30:00', 'delivered', 89.99, 'Corsair Vengeance 16GB DDR4', 2, '654 Maple Drive, Town', '654 Maple Drive, Town', 'Credit Card', 'paid', 'RAM upgrade for existing system'),
(1, 13, '2024-01-20 13:15:00', 'confirmed', 199.99, 'Samsung 980 PRO 1TB SSD', 1, '123 Main Street, City', '123 Main Street, City', 'Credit Card', 'paid', 'Storage upgrade'),
(6, 15, '2024-01-21 08:45:00', 'processing', 699.99, 'NVIDIA RTX 3080', 1, '987 Cedar Lane, Village', '987 Cedar Lane, Village', 'PayPal', 'paid', 'Gaming graphics card'),
(7, 17, '2024-01-22 15:20:00', 'pending', 99.99, 'Logitech MX Master 3', 1, '147 Birch Street, City', '147 Birch Street, City', 'Credit Card', 'paid', 'Wireless mouse'),
(8, 19, '2024-01-23 12:10:00', 'shipped', 399.99, 'Dell UltraSharp 27" Monitor', 1, '258 Spruce Avenue, Town', '258 Spruce Avenue, Town', 'Credit Card', 'paid', 'Professional monitor for work');

-- Insert Order Details (ignore duplicates)
INSERT IGNORE INTO orderdetails (Product_Id, Order_Id, Unit_price, Quantity, Total_Price) VALUES
(1, 1, 1299.99, 1, 1299.99),
(3, 2, 699.99, 1, 699.99),
(8, 3, 399.99, 1, 399.99),
(2, 4, 2499.99, 1, 2499.99),
(11, 5, 89.99, 2, 179.98),
(13, 6, 199.99, 1, 199.99),
(15, 7, 699.99, 1, 699.99),
(17, 8, 99.99, 1, 99.99),
(19, 9, 399.99, 1, 399.99);

-- Insert Repair Order Data (ignore duplicates)
INSERT IGNORE INTO repair_order (Customer_ID, Technician_id, Device_Name, Device_Serial_No, Repair_Status, Warranty_Period, Repair_Description, Status_Update, Estimated_Cost, Actual_Cost) VALUES
(1, 1, 'Dell Inspiron 15', 'DL123456789', 'completed', 90, 'Screen replacement and keyboard repair', 'Repair completed successfully. Device tested and working properly.', 250.00, 245.00),
(2, 2, 'HP Pavilion 14', 'HP987654321', 'in_progress', 60, 'Motherboard replacement due to power issues', 'Motherboard ordered. Waiting for part delivery.', 400.00, NULL),
(3, 3, 'Lenovo ThinkPad E15', 'LN456789123', 'pending', 30, 'Battery replacement and system optimization', 'Diagnosis completed. Battery replacement scheduled.', 120.00, NULL),
(4, 1, 'MacBook Air M1', 'MB789123456', 'completed', 90, 'Logic board repair and SSD upgrade', 'Logic board repaired and 512GB SSD installed. System running smoothly.', 600.00, 580.00),
(5, 4, 'ASUS ROG Gaming Laptop', 'AS321654987', 'in_progress', 60, 'Graphics card replacement and thermal paste application', 'Graphics card replaced. Testing performance benchmarks.', 350.00, NULL),
(6, 2, 'Dell XPS 13', 'DL654321987', 'pending', 30, 'Screen flickering issue diagnosis', 'Initial diagnosis shows possible display cable issue.', 150.00, NULL),
(7, 5, 'HP EliteBook 840', 'HP147258369', 'completed', 90, 'RAM upgrade and system cleanup', 'RAM upgraded to 16GB. System optimized and cleaned.', 180.00, 175.00),
(8, 3, 'Lenovo Yoga 7i', 'LN963852741', 'in_progress', 60, 'Hinge repair and screen replacement', 'Hinge mechanism repaired. Screen replacement in progress.', 300.00, NULL);

-- Insert Repair Item Data (ignore duplicates)
INSERT IGNORE INTO repair_item (Repair_Order_ID, Product_Id, Quantity_Used, Cost, Total_Cost) VALUES
(1, 11, 1, 89.99, 89.99), -- RAM for Dell Inspiron
(1, 13, 1, 199.99, 199.99), -- SSD for Dell Inspiron
(2, 8, 1, 399.99, 399.99), -- Motherboard for HP Pavilion
(4, 13, 1, 199.99, 199.99), -- SSD for MacBook Air
(4, 11, 1, 89.99, 89.99), -- RAM for MacBook Air
(5, 15, 1, 699.99, 699.99), -- Graphics card for ASUS ROG
(7, 11, 1, 89.99, 89.99), -- RAM for HP EliteBook
(8, 19, 1, 399.99, 399.99); -- Monitor for Lenovo Yoga

-- Insert Appointment Data (ignore duplicates)
INSERT IGNORE INTO appointment (Customer_ID, Technician_id, Appointment_Date, Appointment_Time, Service_Type, Status, Notes) VALUES
(1, 1, '2024-01-25', '10:00:00', 'Repair', 'scheduled', 'Screen replacement appointment'),
(2, 2, '2024-01-26', '14:00:00', 'Diagnosis', 'scheduled', 'Motherboard diagnosis'),
(3, 3, '2024-01-27', '09:30:00', 'Repair', 'scheduled', 'Battery replacement'),
(4, 1, '2024-01-28', '11:00:00', 'Consultation', 'scheduled', 'System upgrade consultation'),
(5, 4, '2024-01-29', '15:30:00', 'Repair', 'scheduled', 'Graphics card installation');

-- Insert Payment Data (ignore duplicates)
INSERT IGNORE INTO payment (Order_Id, Payment_Method, Amount, Payment_Status, Payment_Date, Transaction_ID) VALUES
(1, 'Credit Card', 1299.99, 'completed', '2024-01-15 10:35:00', 'TXN001234567'),
(2, 'PayPal', 699.99, 'completed', '2024-01-16 14:25:00', 'TXN002345678'),
(3, 'Credit Card', 399.99, 'completed', '2024-01-17 09:20:00', 'TXN003456789'),
(4, 'Bank Transfer', 2499.99, 'pending', NULL, 'TXN004567890'),
(5, 'Credit Card', 179.98, 'completed', '2024-01-19 11:35:00', 'TXN005678901'),
(6, 'Credit Card', 199.99, 'completed', '2024-01-20 13:20:00', 'TXN006789012'),
(7, 'PayPal', 699.99, 'completed', '2024-01-21 08:50:00', 'TXN007890123'),
(8, 'Credit Card', 99.99, 'completed', '2024-01-22 15:25:00', 'TXN008901234'),
(9, 'Credit Card', 399.99, 'completed', '2024-01-23 12:15:00', 'TXN009012345');

-- Insert Receipt Data (ignore duplicates)
INSERT IGNORE INTO receipt (Payment_Id, Receipt_Number, Issue_Date, Tax_Amount, Total_Amount) VALUES
(1, 'RCP001234', '2024-01-15 10:40:00', 104.00, 1403.99),
(2, 'RCP002345', '2024-01-16 14:30:00', 56.00, 755.99),
(3, 'RCP003456', '2024-01-17 09:25:00', 32.00, 431.99),
(5, 'RCP005678', '2024-01-19 11:40:00', 14.40, 194.38),
(6, 'RCP006789', '2024-01-20 13:25:00', 16.00, 215.99),
(7, 'RCP007890', '2024-01-21 08:55:00', 56.00, 755.99),
(8, 'RCP008901', '2024-01-22 15:30:00', 8.00, 107.99),
(9, 'RCP009012', '2024-01-23 12:20:00', 32.00, 431.99);

-- Insert Invoice Data (ignore duplicates)
INSERT IGNORE INTO invoice (Order_Id, Invoice_Number, Issue_Date, Due_Date, Tax_Rate, Subtotal, Tax_Amount, Total_Amount, Status) VALUES
(1, 'INV001234', '2024-01-15', '2024-02-15', 8.0, 1299.99, 104.00, 1403.99, 'paid'),
(2, 'INV002345', '2024-01-16', '2024-02-16', 8.0, 699.99, 56.00, 755.99, 'paid'),
(3, 'INV003456', '2024-01-17', '2024-02-17', 8.0, 399.99, 32.00, 431.99, 'paid'),
(4, 'INV004567', '2024-01-18', '2024-02-18', 8.0, 2499.99, 200.00, 2699.99, 'pending'),
(5, 'INV005678', '2024-01-19', '2024-02-19', 8.0, 179.98, 14.40, 194.38, 'paid'),
(6, 'INV006789', '2024-01-20', '2024-02-20', 8.0, 199.99, 16.00, 215.99, 'paid'),
(7, 'INV007890', '2024-01-21', '2024-02-21', 8.0, 699.99, 56.00, 755.99, 'paid'),
(8, 'INV008901', '2024-01-22', '2024-02-22', 8.0, 99.99, 8.00, 107.99, 'paid'),
(9, 'INV009012', '2024-01-23', '2024-02-23', 8.0, 399.99, 32.00, 431.99, 'paid');

-- Insert Deliver Data (ignore duplicates)
INSERT IGNORE INTO deliver (Order_Id, Delivery_Date, Delivery_Status, Tracking_Number, Delivery_Address, Delivery_Notes) VALUES
(1, '2024-01-16', 'delivered', 'TRK001234567', '123 Main Street, City', 'Package delivered to front door. Customer confirmed receipt.'),
(2, '2024-01-18', 'in_transit', 'TRK002345678', '456 Oak Avenue, Town', 'Package out for delivery. Expected delivery by 5 PM.'),
(3, '2024-01-19', 'delivered', 'TRK003456789', '789 Pine Road, Village', 'Package delivered to customer. Signature required.'),
(5, '2024-01-20', 'delivered', 'TRK005678901', '654 Maple Drive, Town', 'Package delivered to mailbox. Customer notified.'),
(6, '2024-01-21', 'in_transit', 'TRK006789012', '123 Main Street, City', 'Package in transit. Expected delivery tomorrow.'),
(7, '2024-01-22', 'in_transit', 'TRK007890123', '987 Cedar Lane, Village', 'Package picked up from warehouse.'),
(8, '2024-01-23', 'delivered', 'TRK008901234', '147 Birch Street, City', 'Package delivered to customer.'),
(9, '2024-01-24', 'in_transit', 'TRK009012345', '258 Spruce Avenue, Town', 'Package in transit. Expected delivery in 2 days.');

-- Insert Repair Payment Data (ignore duplicates)
INSERT IGNORE INTO repair_payment (Repair_Order_ID, Payment_Method, Amount, Payment_Status, Payment_Date, Transaction_ID) VALUES
(1, 'Credit Card', 245.00, 'completed', '2024-01-20 14:30:00', 'REP001234567'),
(4, 'Cash', 580.00, 'completed', '2024-01-22 10:15:00', 'REP002345678'),
(7, 'Credit Card', 175.00, 'completed', '2024-01-24 16:45:00', 'REP003456789');

-- Insert Feedback Data (ignore duplicates)
INSERT IGNORE INTO feedback (Customer_ID, Order_Id, Rating, Comment, Feedback_Date, Is_Public) VALUES
(1, 1, 5, 'Excellent service! Fast delivery and product exactly as described.', '2024-01-17 09:00:00', 1),
(2, 2, 4, 'Good product, but delivery was a bit slow. Overall satisfied.', '2024-01-19 14:30:00', 1),
(3, 3, 5, 'Perfect! Great customer service and fast shipping.', '2024-01-18 11:15:00', 1),
(5, 5, 5, 'Amazing quality! Will definitely order again.', '2024-01-20 16:45:00', 1),
(6, 6, 4, 'Good product, works as expected. Minor packaging issue.', '2024-01-21 13:20:00', 1),
(7, 7, 5, 'Outstanding! Exceeded my expectations.', '2024-01-22 10:30:00', 1),
(8, 8, 5, 'Great mouse! Very comfortable and responsive.', '2024-01-23 15:10:00', 1),
(9, 9, 4, 'Good monitor, but setup instructions could be clearer.', '2024-01-24 12:45:00', 1);

COMMIT;







































