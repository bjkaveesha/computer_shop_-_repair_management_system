#!/bin/bash

echo "🚀 Setting up Computer Shop Management System..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL is not installed. Please install MySQL first."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install customer app dependencies
echo "📦 Installing customer app dependencies..."
cd customer && npm install && cd ..

# Install admin app dependencies
echo "📦 Installing admin app dependencies..."
cd admin && npm install && cd ..

# Install technician app dependencies
echo "📦 Installing technician app dependencies..."
cd technician && npm install && cd ..

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend && npm install && cd ..

echo "✅ All dependencies installed successfully!"

# Create environment files
echo "⚙️ Creating environment files..."

# Backend environment
if [ ! -f backend/.env ]; then
    cp backend/env.example backend/.env
    echo "📝 Created backend/.env - Please update with your database credentials"
fi

# Customer environment
if [ ! -f customer/.env ]; then
    cp customer/env.example customer/.env
    echo "📝 Created customer/.env"
fi

# Admin environment
if [ ! -f admin/.env ]; then
    cp admin/env.example admin/.env
    echo "📝 Created admin/.env"
fi

# Technician environment
if [ ! -f technician/.env ]; then
    cp technician/env.example technician/.env
    echo "📝 Created technician/.env"
fi

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Update backend/.env with your MySQL database credentials"
echo "2. Create the database and run the schema:"
echo "   mysql -u root -p < database/schema.sql"
echo "3. Start the development servers:"
echo "   npm run dev"
echo ""
echo "🌐 Access URLs:"
echo "   Customer Interface: http://localhost:3000"
echo "   Admin Interface: http://localhost:3001"
echo "   Technician Interface: http://localhost:3002"
echo "   Backend API: http://localhost:5000"
echo ""
echo "🔑 Default Admin Credentials:"
echo "   Email: admin@computershop.com"
echo "   Password: password"
echo ""









