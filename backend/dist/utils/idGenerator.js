"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCategoryId = generateCategoryId;
exports.generateProductId = generateProductId;
exports.generateSku = generateSku;
const database_1 = require("./database");
const nanoid_1 = require("nanoid");
// Custom alphabet with only numbers for cat001, prd001 format
const numericAlphabet = '0123456789';
// Generate nanoid with 3 digits (000-999, but unique)
const generateNumericId = (0, nanoid_1.customAlphabet)(numericAlphabet, 3);
/**
 * Generate unique category ID with different prefixes for levels:
 * - Parent: Pcat001
 * - Subcategory: Scat001
 * Uses nanoid to ensure uniqueness within each prefix scope.
 */
async function generateCategoryId(level = 'parent') {
    const pool = (0, database_1.getConnection)();
    try {
        // Generate a unique numeric ID using nanoid
        let categoryCode;
        let attempts = 0;
        const maxAttempts = 10;
        const prefix = level === 'parent' ? 'Pcat' : 'Scat';
        do {
            // Generate 3-digit numeric code (001-999)
            const numericCode = generateNumericId();
            categoryCode = `${prefix}${numericCode}`;
            // Check if this code already exists (handle both with and without Category_Code column)
            try {
                const [existing] = await pool.execute(`SELECT Category_ID FROM category WHERE Category_Code = ?`, [categoryCode]);
                if (existing.length === 0) {
                    // Code is unique, use it
                    return categoryCode;
                }
            }
            catch (error) {
                // If Category_Code column doesn't exist, just return the generated code
                if (error.code === 'ER_BAD_FIELD_ERROR') {
                    return categoryCode;
                }
                throw error;
            }
            attempts++;
        } while (attempts < maxAttempts);
        // If all attempts failed, use timestamp as fallback
        const timestamp = Date.now().toString().slice(-6);
        return `${prefix}${timestamp}`;
    }
    catch (error) {
        console.error('Error generating category ID:', error);
        // Fallback: use timestamp-based ID
        const timestamp = Date.now().toString().slice(-6);
        const prefix = level === 'parent' ? 'Pcat' : 'Scat';
        return `${prefix}${timestamp}`;
    }
}
/**
 * Generate unique product ID in format: prd001, prd002, etc.
 * Uses nanoid to ensure uniqueness
 */
async function generateProductId() {
    const pool = (0, database_1.getConnection)();
    try {
        // Generate a unique numeric ID using nanoid
        let productCode;
        let attempts = 0;
        const maxAttempts = 10;
        do {
            // Generate 3-digit numeric code (001-999)
            const numericCode = generateNumericId();
            productCode = `prd${numericCode}`;
            // Check if this code already exists (handle both with and without Product_Code column)
            try {
                const [existing] = await pool.execute(`SELECT Product_Id FROM product WHERE Product_Code = ?`, [productCode]);
                if (existing.length === 0) {
                    // Code is unique, use it
                    return productCode;
                }
            }
            catch (error) {
                // If Product_Code column doesn't exist, just return the generated code
                if (error.code === 'ER_BAD_FIELD_ERROR') {
                    return productCode;
                }
                throw error;
            }
            attempts++;
        } while (attempts < maxAttempts);
        // If all attempts failed, use timestamp as fallback
        const timestamp = Date.now().toString().slice(-6);
        return `prd${timestamp}`;
    }
    catch (error) {
        console.error('Error generating product ID:', error);
        // Fallback: use timestamp-based ID
        const timestamp = Date.now().toString().slice(-6);
        return `prd${timestamp}`;
    }
}
/**
 * Generate a unique SKU like SKU-AB12CD34
 */
async function generateSku() {
    const pool = (0, database_1.getConnection)();
    const alphaNum = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const gen8 = (0, nanoid_1.customAlphabet)(alphaNum, 8);
    let attempts = 0;
    const maxAttempts = 10;
    while (attempts < maxAttempts) {
        const sku = `SKU-${gen8()}`;
        try {
            const [rows] = await pool.execute('SELECT Product_Id FROM product WHERE SKU = ?', [sku]);
            if (rows.length === 0) {
                return sku;
            }
        }
        catch {
            // If SKU column not present or other error, just return generated SKU
            return sku;
        }
        attempts++;
    }
    // Fallback to timestamp-based SKU
    return `SKU-${Date.now().toString().slice(-8)}`;
}
//# sourceMappingURL=idGenerator.js.map