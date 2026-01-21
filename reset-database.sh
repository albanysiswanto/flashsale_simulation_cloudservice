#!/bin/bash

# Database Reset Script for Flash Sale Application
# This script resets the database to initial state with fresh inventory

echo "🔄 Resetting Flash Sale Database..."
echo ""

# Execute the init.sql script to reset all data
docker exec -i flashsale-postgres psql -U postgres -d flashsale < database/init.sql

echo ""
echo " ✅ Database reset complete!"
echo ""
echo "📊 Current Inventory Status:"
docker exec flashsale-postgres psql -U postgres -d flashsale -c "SELECT id, name, inventory FROM products ORDER BY id;"

echo ""
echo "⚡ Active Flash Sales:"
docker exec flashsale-postgres psql -U postgres -d flashsale -c "SELECT p.name, fs.discount_percentage, fs.start_time, fs.end_time FROM flash_sales fs JOIN products p ON p.id = fs.product_id WHERE fs.start_time <= NOW() AND fs.end_time >= NOW();"

echo ""
echo "✨ Database is ready for testing!"
