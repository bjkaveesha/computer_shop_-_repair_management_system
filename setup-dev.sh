#!/bin/bash

# Development Setup Script for Computer Shop Application
# This script sets up the development environment with login bypass

echo "Setting up development environment..."

# Create .env files from examples
echo "Creating environment files..."

# Backend
if [ ! -f "backend/.env" ]; then
    cp backend/env.example backend/.env
    echo "Created backend/.env"
else
    echo "Backend .env already exists"
fi

# Admin
if [ ! -f "admin/.env" ]; then
    cp admin/env.example admin/.env
    echo "Created admin/.env"
else
    echo "Admin .env already exists"
fi

# Customer
if [ ! -f "customer/.env" ]; then
    cp customer/env.example customer/.env
    echo "Created customer/.env"
else
    echo "Customer .env already exists"
fi

# Technician
if [ ! -f "technician/.env" ]; then
    cp technician/env.example technician/.env
    echo "Created technician/.env"
else
    echo "Technician .env already exists"
fi

echo ""
echo "Development environment setup complete!"
echo ""
echo "To start the development servers:"
echo "1. Backend: cd backend && npm start"
echo "2. Admin: cd admin && npm start"
echo "3. Customer: cd customer && npm start"
echo "4. Technician: cd technician && npm start"
echo ""
echo "Development login bypass is now enabled!"
echo "You can login without username/password using the 'Development Login' buttons on each login page."
echo ""
echo "Available development roles:"
echo "- Admin: Full system access"
echo "- Technician: Repair management access"
echo "- Customer: Customer portal access"



