#!/bin/bash
# Change DB_USER from phpmyadmin to root
sed -i 's/^DB_USER=.*/DB_USER=root/' /media/NewVolume/computerShop/backend/.env
echo "✅ Changed DB_USER to root"
echo ""
echo "Now try restarting: npm run dev"
echo ""
echo "If it still fails, you may need to set DB_PASSWORD to empty:"
echo "  DB_PASSWORD="























