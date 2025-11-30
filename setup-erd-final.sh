#!/bin/bash

# ERD Database Setup Script for Computer Shop Management System
# Final version with proper foreign key handling

echo "=========================================="
echo "Computer Shop ERD Database Setup"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

# Predefined credentials
MYSQL_USER="phpmyadmin"
MYSQL_PASSWORD="Jalitha@1017"
DB_NAME="phpmyadmin"  # Use existing phpmyadmin database

# Check if MySQL is installed
check_mysql() {
    print_header "Checking MySQL installation..."
    if ! command -v mysql &> /dev/null; then
        print_error "MySQL is not installed. Please install MySQL first."
        exit 1
    fi
    print_status "MySQL is installed"
}

# Check if MySQL service is running
check_mysql_service() {
    print_header "Checking MySQL service..."
    if ! systemctl is-active --quiet mysql; then
        print_warning "MySQL service is not running. Starting MySQL..."
        sudo systemctl start mysql
    fi
    print_status "MySQL service is running"
}

# Test database connection
test_connection() {
    print_header "Testing database connection..."
    
    mysql -u $MYSQL_USER -p$MYSQL_PASSWORD $DB_NAME -e "SELECT 1;" > /dev/null 2>&1
    
    if [ $? -eq 0 ]; then
        print_status "Database connection successful"
    else
        print_error "Database connection failed"
        exit 1
    fi
}

# Create ERD schema in phpmyadmin database
setup_erd_schema() {
    print_header "Setting up ERD-based database schema in phpmyadmin database..."
    
    # Create a modified schema that works in the existing database
    mysql -u $MYSQL_USER -p$MYSQL_PASSWORD $DB_NAME << 'EOF'
-- Disable foreign key checks temporarily
SET FOREIGN_KEY_CHECKS = 0;

-- Drop existing tables if they exist (to avoid conflicts)
DROP TABLE IF EXISTS repair_item;
DROP TABLE IF EXISTS repair_order;
DROP TABLE IF EXISTS appointment;
DROP TABLE IF EXISTS orderdetails;
DROP TABLE IF EXISTS `order`;
DROP TABLE IF EXISTS stock;
DROP TABLE IF EXISTS product;
DROP TABLE IF EXISTS category;
DROP TABLE IF EXISTS technician;
DROP TABLE IF EXISTS customer;
DROP TABLE IF EXISTS admin;
DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS deliver;
DROP TABLE IF EXISTS invoice;
DROP TABLE IF EXISTS repair_payment;
DROP TABLE IF EXISTS receipt;
DROP TABLE IF EXISTS payment;
DROP TABLE IF EXISTS admin_technician;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- =============================================
-- CORE ENTITIES FROM ERD (in correct order)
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

-- Invoice table (from ERD) - Create before deliver table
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

-- Deliver table (from ERD) - Create after invoice table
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

-- Admin-Technician relationship table
CREATE TABLE admin_technician (
    Admin_ID INT,
    Technician_Id INT,
    Assigned_Date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Admin_ID, Technician_Id),
    FOREIGN KEY (Admin_ID) REFERENCES admin(Admin_ID) ON DELETE CASCADE,
    FOREIGN KEY (Technician_Id) REFERENCES technician(Technician_Id) ON DELETE CASCADE
);
EOF

    if [ $? -eq 0 ]; then
        print_status "ERD schema created successfully in phpmyadmin database"
    else
        print_error "Failed to create ERD schema"
        exit 1
    fi
}

# Create sample data
create_sample_data() {
    print_header "Creating sample data..."
    
    mysql -u $MYSQL_USER -p$MYSQL_PASSWORD $DB_NAME << 'EOF'
-- Insert sample admin
INSERT INTO admin (Admin_Name, Username, Password, Email) VALUES 
('System Administrator', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@computershop.com');

-- Insert sample technician
INSERT INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, Username, Password) VALUES 
('John Smith', '0771234567', '123456789V', '123 Main Street, Colombo', 'john@computershop.com', 'Senior Technician', 'john_tech', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Insert sample customer
INSERT INTO customer (Name, Address, Contact_number, email, NIC, UserName, Password) VALUES 
('Jane Doe', '456 Oak Avenue, Kandy', '0779876543', 'jane@email.com', '987654321V', 'jane_customer', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Insert sample categories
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

-- Create stock entries
INSERT INTO stock (Stock_Code, Product_Id, Stock_Quantity, Quantity, Price, Description, Amount) VALUES 
('STK-DELL-001', 1, 10, 10, 599.99, 'Dell Inspiron 15 3000 Stock', 5999.90),
('STK-HP-001', 2, 5, 5, 799.99, 'HP Pavilion Desktop Stock', 3999.95),
('STK-SAMSUNG-001', 3, 15, 15, 299.99, 'Samsung Monitor Stock', 4499.85),
('STK-LOG-001', 4, 50, 50, 29.99, 'Logitech Mouse Stock', 1499.50),
('STK-WIN-001', 5, 25, 25, 139.99, 'Windows 11 Stock', 3499.75);
EOF

    print_status "Sample data created successfully"
}

# Update backend configuration
update_backend_config() {
    print_header "Updating backend configuration..."
    
    # Create .env file for backend
    cat > backend/.env << EOF
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=phpmyadmin
DB_PASSWORD=Jalitha@1017
DB_NAME=phpmyadmin

# JWT Configuration
JWT_SECRET=$(openssl rand -base64 32)
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=5000
NODE_ENV=development

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880

# CORS Configuration
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://localhost:3002

# Development Configuration
DEV_MODE=true
DEV_BYPASS_AUTH=true
EOF

    print_status "Backend configuration updated"
}

# Install backend dependencies
install_backend_deps() {
    print_header "Installing backend dependencies..."
    
    cd backend
    npm install
    cd ..
    
    print_status "Backend dependencies installed"
}

# Test database connection
test_database() {
    print_header "Testing database connection..."
    
    mysql -u $MYSQL_USER -p$MYSQL_PASSWORD $DB_NAME -e "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = '$DB_NAME';"
    
    if [ $? -eq 0 ]; then
        print_status "Database connection successful"
    else
        print_error "Database connection failed"
        exit 1
    fi
}

# Main execution
main() {
    echo "Starting ERD Database Setup in phpmyadmin database..."
    echo
    
    check_mysql
    check_mysql_service
    test_connection
    setup_erd_schema
    create_sample_data
    update_backend_config
    install_backend_deps
    test_database
    
    echo
    print_status "=========================================="
    print_status "ERD Database Setup Complete!"
    print_status "=========================================="
    echo
    echo "Database: $DB_NAME"
    echo "User: $MYSQL_USER"
    echo "Host: localhost:3306"
    echo
    echo "Next steps:"
    echo "1. Start the backend server: cd backend && npm start"
    echo "2. Start the frontend applications:"
    echo "   - Admin: cd admin && npm start"
    echo "   - Customer: cd customer && npm start"
    echo "   - Technician: cd technician && npm start"
    echo
    echo "Development login bypass is enabled for all applications."
    echo "You can use 'Skip Login' or 'Development Login' buttons on login pages."
    echo
    print_status "Setup completed successfully!"
}

# Run main function
main "$@"







































