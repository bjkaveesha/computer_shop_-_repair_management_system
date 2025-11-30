#!/bin/bash
# Script to update .env file with correct database settings

ENV_FILE="/media/NewVolume/computerShop/backend/.env"

echo "Updating .env file..."

# Update DB_NAME
sed -i 's/^DB_NAME=.*/DB_NAME=Computer_shop/' "$ENV_FILE"

echo "✅ Updated DB_NAME to Computer_shop"
echo ""
echo "📝 Please manually check and update:"
echo "   - DB_USER (try 'root' if 'phpmyadmin' doesn't work)"
echo "   - DB_PASSWORD (your MySQL password)"
echo ""
echo "Current .env file:"
cat "$ENV_FILE"
