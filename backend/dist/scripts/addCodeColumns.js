"use strict";
/**
 * Script to add Category_Code and Product_Code columns to MySQL database tables
 * Run this with: npx ts-node src/scripts/addCodeColumns.ts
 * Or compile and run: npm run build && node dist/scripts/addCodeColumns.js
 */
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../utils/database");
async function addCodeColumns() {
    const pool = (0, database_1.getConnection)();
    try {
        console.log('🔄 Starting migration: Adding Category_Code and Product_Code columns to MySQL database...');
        console.log('');
        // Add Category_Code column to category table
        try {
            await pool.execute(`
        ALTER TABLE category 
        ADD COLUMN Category_Code VARCHAR(20) UNIQUE AFTER Category_ID
      `);
            console.log('✅ Added Category_Code column to category table');
        }
        catch (error) {
            if (error.code === 'ER_DUP_FIELD_NAME') {
                console.log('ℹ️  Category_Code column already exists in category table, skipping...');
            }
            else {
                console.error('❌ Error adding Category_Code column:', error.message);
                throw error;
            }
        }
        // Add Product_Code column to product table
        try {
            await pool.execute(`
        ALTER TABLE product 
        ADD COLUMN Product_Code VARCHAR(20) UNIQUE AFTER Product_Id
      `);
            console.log('✅ Added Product_Code column to product table');
        }
        catch (error) {
            if (error.code === 'ER_DUP_FIELD_NAME') {
                console.log('ℹ️  Product_Code column already exists in product table, skipping...');
            }
            else {
                console.error('❌ Error adding Product_Code column:', error.message);
                throw error;
            }
        }
        console.log('');
        console.log('🔄 Generating codes for existing records...');
        // Generate codes for existing categories using nanoid format (cat001, cat002, etc.)
        // First, check if we can use the Category_Code column
        try {
            const [categoryResult] = await pool.execute(`
        UPDATE category 
        SET Category_Code = CONCAT('cat', LPAD(Category_ID, 3, '0'))
        WHERE Category_Code IS NULL OR Category_Code = ''
      `);
            const affectedRows = categoryResult.affectedRows || 0;
            console.log(`✅ Generated Category_Code for ${affectedRows} existing categories`);
        }
        catch (error) {
            if (error.code === 'ER_BAD_FIELD_ERROR') {
                console.log('⚠️  Category_Code column not found, skipping code generation for categories');
            }
            else {
                console.error('❌ Error generating Category_Code:', error.message);
            }
        }
        // Generate codes for existing products using nanoid format (prd001, prd002, etc.)
        try {
            const [productResult] = await pool.execute(`
        UPDATE product 
        SET Product_Code = CONCAT('prd', LPAD(Product_Id, 3, '0'))
        WHERE Product_Code IS NULL OR Product_Code = ''
      `);
            const affectedRows = productResult.affectedRows || 0;
            console.log(`✅ Generated Product_Code for ${affectedRows} existing products`);
        }
        catch (error) {
            if (error.code === 'ER_BAD_FIELD_ERROR') {
                console.log('⚠️  Product_Code column not found, skipping code generation for products');
            }
            else {
                console.error('❌ Error generating Product_Code:', error.message);
            }
        }
        console.log('');
        console.log('✅ Migration completed successfully!');
        console.log('');
        console.log('📝 Note: New categories and products will automatically get codes like cat001, prd001 when created.');
        console.log('');
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Migration failed:', error);
        console.error('');
        console.error('💡 You can also run the SQL script manually:');
        console.error('   database/add_code_columns_simple.sql');
        process.exit(1);
    }
}
// Run the migration
addCodeColumns();
//# sourceMappingURL=addCodeColumns.js.map