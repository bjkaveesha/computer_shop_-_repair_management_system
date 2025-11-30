#!/bin/bash

# ERD Database Setup Script for Computer Shop Management System
# This script sets up the database according to the Entity-Relationship Diagram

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

# Check if MySQL is installed
check_mysql() {
    print_header "Checking MySQL installation..."
    if ! command -v mysql &> /dev/null; then
        print_error "MySQL is not installed. Please install MySQL first."
        echo "Ubuntu/Debian: sudo apt-get install mysql-server"
        echo "CentOS/RHEL: sudo yum install mysql-server"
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
        if [ $? -ne 0 ]; then
            print_error "Failed to start MySQL service"
            exit 1
        fi
    fi
    print_status "MySQL service is running"
}

# Get database credentials
get_db_credentials() {
    print_header "Database Configuration"
    echo "Please provide MySQL database credentials:"
    
    read -p "MySQL root password: " -s MYSQL_ROOT_PASSWORD
    echo
    
    read -p "Database name (default: computer_shop_db): " DB_NAME
    DB_NAME=${DB_NAME:-computer_shop_db}
    
    read -p "Database user (default: shop_user): " DB_USER
    DB_USER=${DB_USER:-shop_user}
    
    read -p "Database password: " -s DB_PASSWORD
    echo
    
    print_status "Database configuration completed"
}

# Create database and user
setup_database() {
    print_header "Setting up database and user..."
    
    mysql -u root -p$MYSQL_ROOT_PASSWORD << EOF
CREATE DATABASE IF NOT EXISTS $DB_NAME;
CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON $DB_NAME.* TO '$DB_USER'@'localhost';
FLUSH PRIVILEGES;
EOF

    if [ $? -eq 0 ]; then
        print_status "Database and user created successfully"
    else
        print_error "Failed to create database or user"
        exit 1
    fi
}

# Run ERD schema
setup_erd_schema() {
    print_header "Setting up ERD-based database schema..."
    
    mysql -u $DB_USER -p$DB_PASSWORD $DB_NAME < database/erd_schema.sql
    
    if [ $? -eq 0 ]; then
        print_status "ERD schema created successfully"
    else
        print_error "Failed to create ERD schema"
        exit 1
    fi
}

# Update backend configuration
update_backend_config() {
    print_header "Updating backend configuration..."
    
    # Create .env file for backend
    cat > backend/.env << EOF
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME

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

# Create sample data
create_sample_data() {
    print_header "Creating sample data..."
    
    mysql -u $DB_USER -p$DB_PASSWORD $DB_NAME << EOF
-- Insert sample admin
INSERT INTO admin (Admin_Name, Username, Password, Email) VALUES 
('System Administrator', 'admin', '\$2a\$10\$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@computershop.com');

-- Insert sample technician
INSERT INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, Username, Password) VALUES 
('John Smith', '0771234567', '123456789V', '123 Main Street, Colombo', 'john@computershop.com', 'Senior Technician', 'john_tech', '\$2a\$10\$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Insert sample customer
INSERT INTO customer (Name, Address, Contact_number, email, NIC, UserName, Password) VALUES 
('Jane Doe', '456 Oak Avenue, Kandy', '0779876543', 'jane@email.com', '987654321V', 'jane_customer', '\$2a\$10\$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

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

# Test database connection
test_database() {
    print_header "Testing database connection..."
    
    mysql -u $DB_USER -p$DB_PASSWORD $DB_NAME -e "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = '$DB_NAME';"
    
    if [ $? -eq 0 ]; then
        print_status "Database connection successful"
    else
        print_error "Database connection failed"
        exit 1
    fi
}

# Create API documentation
create_api_docs() {
    print_header "Creating API documentation..."
    
    cat > API_ENDPOINTS.md << 'EOF'
# Computer Shop Management System - API Endpoints

## Authentication Endpoints
- POST /api/auth/login - User login
- POST /api/auth/register - User registration
- POST /api/auth/dev-login - Development login bypass
- GET /api/auth/profile - Get user profile
- POST /api/auth/logout - User logout

## Admin Endpoints
- GET /api/admin/dashboard - Admin dashboard data
- GET /api/admin/customers - List all customers
- GET /api/admin/technicians - List all technicians
- POST /api/admin/technicians - Create technician
- PUT /api/admin/technicians/:id - Update technician
- DELETE /api/admin/technicians/:id - Delete technician

## Customer Endpoints
- GET /api/customers - List customers
- GET /api/customers/:id - Get customer details
- PUT /api/customers/:id - Update customer
- GET /api/customers/:id/orders - Get customer orders
- GET /api/customers/:id/repairs - Get customer repairs

## Product Endpoints
- GET /api/products - List products
- GET /api/products/:id - Get product details
- POST /api/products - Create product
- PUT /api/products/:id - Update product
- DELETE /api/products/:id - Delete product
- GET /api/products/categories - List categories

## Order Endpoints
- GET /api/orders - List orders
- GET /api/orders/:id - Get order details
- POST /api/orders - Create order
- PUT /api/orders/:id/status - Update order status
- PUT /api/orders/:id/cancel - Cancel order

## Repair Endpoints
- GET /api/repairs - List repairs
- GET /api/repairs/:id - Get repair details
- POST /api/repairs - Create repair order
- PUT /api/repairs/:id/status - Update repair status
- PUT /api/repairs/:id/assign - Assign technician
- POST /api/repairs/:id/items - Add repair items

## Appointment Endpoints
- GET /api/appointments - List appointments
- GET /api/appointments/:id - Get appointment details
- POST /api/appointments - Create appointment
- PUT /api/appointments/:id - Update appointment
- DELETE /api/appointments/:id - Cancel appointment

## Inventory Endpoints
- GET /api/inventory/overview - Inventory overview
- GET /api/inventory/transactions - Inventory transactions
- POST /api/inventory/adjust - Adjust inventory
- POST /api/inventory/bulk-update - Bulk update inventory

## Report Endpoints
- GET /api/reports/sales - Sales report
- GET /api/reports/inventory - Inventory report
- GET /api/reports/repairs - Repair report
- GET /api/reports/customers - Customer report
- GET /api/reports/financial - Financial report
- GET /api/reports/dashboard - Dashboard data

## Payment Endpoints
- POST /api/payments - Process payment
- GET /api/payments/:id - Get payment details
- POST /api/payments/:id/refund - Process refund

## Invoice Endpoints
- GET /api/invoices - List invoices
- GET /api/invoices/:id - Get invoice details
- POST /api/invoices - Create invoice
- PUT /api/invoices/:id - Update invoice
- POST /api/invoices/:id/send - Send invoice

## Delivery Endpoints
- GET /api/deliveries - List deliveries
- GET /api/deliveries/:id - Get delivery details
- POST /api/deliveries - Create delivery
- PUT /api/deliveries/:id/status - Update delivery status

## Feedback Endpoints
- GET /api/feedback - List feedback
- POST /api/feedback - Submit feedback
- PUT /api/feedback/:id/approve - Approve feedback
- DELETE /api/feedback/:id - Delete feedback
EOF

    print_status "API documentation created"
}

# Main execution
main() {
    echo "Starting ERD Database Setup..."
    echo
    
    check_mysql
    check_mysql_service
    get_db_credentials
    setup_database
    setup_erd_schema
    update_backend_config
    install_backend_deps
    create_sample_data
    test_database
    create_api_docs
    
    echo
    print_status "=========================================="
    print_status "ERD Database Setup Complete!"
    print_status "=========================================="
    echo
    echo "Database: $DB_NAME"
    echo "User: $DB_USER"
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
