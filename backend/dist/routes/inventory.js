"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Get inventory overview (Admin only)
router.get('/overview', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        // NOTE: Inventory is now based on the ERD `product` table
        // Get low stock products (Quantity <= Min_Stock_Level)
        const [lowStockProducts] = await pool.execute(`SELECT 
         p.Product_Id   AS id,
         p.Product_Name AS name,
         p.SKU          AS sku,
         p.Quantity     AS stock_quantity,
         p.Min_Stock_Level AS min_stock_level,
         p.Price
       FROM product p
       WHERE p.Quantity <= p.Min_Stock_Level
         AND p.Is_Active = 1
       ORDER BY p.Quantity ASC`);
        // Get out of stock products (Quantity = 0)
        const [outOfStockProducts] = await pool.execute(`SELECT 
         p.Product_Id   AS id,
         p.Product_Name AS name,
         p.SKU          AS sku,
         p.Quantity     AS stock_quantity,
         p.Min_Stock_Level AS min_stock_level,
         p.Price
       FROM product p
       WHERE p.Quantity = 0
         AND p.Is_Active = 1
       ORDER BY p.Product_Name ASC`);
        // Get total inventory value
        const [inventoryValue] = await pool.execute(`SELECT 
         COUNT(*)                        AS total_products,
         SUM(Quantity)                   AS total_quantity,
         SUM(Quantity * Cost_Price)      AS total_cost_value,
         SUM(Quantity * Price)           AS total_retail_value
       FROM product 
       WHERE Is_Active = 1`);
        const response = {
            success: true,
            message: 'Inventory overview retrieved successfully',
            data: {
                low_stock: lowStockProducts,
                out_of_stock: outOfStockProducts,
                summary: inventoryValue[0]
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get inventory overview error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get inventory transactions (Admin only)
router.get('/transactions', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { product_id, transaction_type, reference_type, page = 1, limit = 50 } = req.query;
        const pool = (0, database_1.getConnection)();
        let query = `
      SELECT it.*, 
             p.Product_Name as product_name, 
             p.SKU,
             e.first_name as employee_first_name, e.last_name as employee_last_name
      FROM inventory_transactions it
      JOIN product p ON it.product_id = p.Product_Id
      LEFT JOIN employees e ON it.created_by = e.id
      WHERE 1=1
    `;
        const params = [];
        if (product_id) {
            query += ' AND it.product_id = ?';
            params.push(product_id);
        }
        if (transaction_type) {
            query += ' AND it.transaction_type = ?';
            params.push(transaction_type);
        }
        if (reference_type) {
            query += ' AND it.reference_type = ?';
            params.push(reference_type);
        }
        query += ' ORDER BY it.created_at DESC';
        // Add pagination
        const offset = (Number(page) - 1) * Number(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(Number(limit), offset);
        const [transactions] = await pool.execute(query, params);
        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM inventory_transactions it WHERE 1=1';
        const countParams = [];
        if (product_id) {
            countQuery += ' AND it.product_id = ?';
            countParams.push(product_id);
        }
        if (transaction_type) {
            countQuery += ' AND it.transaction_type = ?';
            countParams.push(transaction_type);
        }
        if (reference_type) {
            countQuery += ' AND it.reference_type = ?';
            countParams.push(reference_type);
        }
        const [countResult] = await pool.execute(countQuery, countParams);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Inventory transactions retrieved successfully',
            data: {
                transactions,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
                    total,
                    pages: Math.ceil(total / Number(limit))
                }
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get inventory transactions error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Adjust inventory (Admin only)
router.post('/adjust', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('product_id').isInt(),
    (0, express_validator_1.body)('quantity').isInt(),
    (0, express_validator_1.body)('notes').optional().isString()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }
        const { product_id, quantity, notes } = req.body;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Get current stock from ERD `product` table
        const [products] = await pool.execute(`SELECT 
         Product_Id   AS id,
         Product_Name AS name,
         Quantity     AS stock_quantity
       FROM product 
       WHERE Product_Id = ? AND Is_Active = 1`, [product_id]);
        const product = products[0];
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        const newQuantity = product.stock_quantity + quantity;
        if (newQuantity < 0) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient stock for adjustment'
            });
        }
        // Start transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            // Update product stock in ERD `product` table
            await connection.execute('UPDATE product SET Quantity = ?, Updated_At = CURRENT_TIMESTAMP WHERE Product_Id = ?', [newQuantity, product_id]);
            // Record inventory transaction
            const transactionType = quantity > 0 ? 'in' : 'out';
            await connection.execute(`INSERT INTO inventory_transactions (product_id, transaction_type, quantity, 
         reference_type, notes, created_by) 
         VALUES (?, ?, ?, 'adjustment', ?, ?)`, [product_id, transactionType, Math.abs(quantity), notes || 'Manual adjustment', userId]);
            await connection.commit();
            const response = {
                success: true,
                message: 'Inventory adjusted successfully',
                data: {
                    product_id,
                    old_quantity: product.stock_quantity,
                    newQuantity,
                    adjustment: quantity
                }
            };
            res.json(response);
        }
        catch (error) {
            await connection.rollback();
            throw error;
        }
        finally {
            connection.release();
        }
    }
    catch (error) {
        console.error('Adjust inventory error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Bulk stock update (Admin only)
router.post('/bulk-update', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('updates').isArray({ min: 1 }),
    (0, express_validator_1.body)('updates.*.product_id').isInt(),
    (0, express_validator_1.body)('updates.*.quantity').isInt({ min: 0 })
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }
        const { updates } = req.body;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Start transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            const results = [];
            for (const update of updates) {
                const { product_id, quantity } = update;
                // Check if product exists (ERD `product` table)
                const [products] = await connection.execute(`SELECT 
             Product_Id   AS id,
             Product_Name AS name,
             Quantity     AS stock_quantity
           FROM product 
           WHERE Product_Id = ? AND Is_Active = 1`, [product_id]);
                const product = products[0];
                if (!product) {
                    throw new Error(`Product with ID ${product_id} not found`);
                }
                const oldQuantity = product.stock_quantity;
                const adjustment = quantity - oldQuantity;
                // Update product stock
                await connection.execute('UPDATE product SET Quantity = ?, Updated_At = CURRENT_TIMESTAMP WHERE Product_Id = ?', [quantity, product_id]);
                // Record inventory transaction if there's a change
                if (adjustment !== 0) {
                    const transactionType = adjustment > 0 ? 'in' : 'out';
                    await connection.execute(`INSERT INTO inventory_transactions (product_id, transaction_type, quantity, 
             reference_type, notes, created_by) 
             VALUES (?, ?, ?, 'adjustment', ?, ?)`, [product_id, transactionType, Math.abs(adjustment), 'Bulk stock update', userId]);
                }
                results.push({
                    product_id,
                    old_quantity: oldQuantity,
                    newQuantity: quantity,
                    adjustment
                });
            }
            await connection.commit();
            const response = {
                success: true,
                message: 'Bulk stock update completed successfully',
                data: results
            };
            res.json(response);
        }
        catch (error) {
            await connection.rollback();
            throw error;
        }
        finally {
            connection.release();
        }
    }
    catch (error) {
        console.error('Bulk stock update error:', error);
        res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : 'Internal server error'
        });
    }
});
// Get product stock history
router.get('/product/:id/history', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 50 } = req.query;
        const pool = (0, database_1.getConnection)();
        // Get product info from ERD `product` table
        const [products] = await pool.execute(`SELECT 
         Product_Id   AS id,
         Product_Name AS name,
         SKU,
         Quantity     AS stock_quantity
       FROM product 
       WHERE Product_Id = ?`, [id]);
        const product = products[0];
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        // Get stock history
        const offset = (Number(page) - 1) * Number(limit);
        const [transactions] = await pool.execute(`SELECT it.*, e.first_name as employee_first_name, e.last_name as employee_last_name
       FROM inventory_transactions it
       LEFT JOIN employees e ON it.created_by = e.id
       WHERE it.product_id = ?
       ORDER BY it.created_at DESC
       LIMIT ? OFFSET ?`, [id, Number(limit), offset]);
        // Get total count
        const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM inventory_transactions WHERE product_id = ?', [id]);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Product stock history retrieved successfully',
            data: {
                product,
                transactions,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
                    total,
                    pages: Math.ceil(total / Number(limit))
                }
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get product stock history error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=inventory.js.map