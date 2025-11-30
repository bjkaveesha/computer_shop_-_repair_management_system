"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const currency_1 = require("../utils/currency");
const router = express_1.default.Router();
// Get all repair items
router.get('/', auth_1.authenticateToken, [
    (0, express_validator_1.query)('repair_order_id').optional().isInt(),
    (0, express_validator_1.query)('product_id').optional().isInt(),
    (0, express_validator_1.query)('page').optional().isInt({ min: 1 }),
    (0, express_validator_1.query)('limit').optional().isInt({ min: 1, max: 100 })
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
        const { repair_order_id, product_id, page = 1, limit = 10 } = req.query;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        let whereClause = 'WHERE 1=1';
        const params = [];
        if (repair_order_id) {
            whereClause += ' AND ri.Repair_Order_ID = ?';
            params.push(repair_order_id);
            // If customer or technician, verify they have access to this repair order
            if (userRole === 'customer') {
                const [repairCheck] = await pool.execute('SELECT Customer_ID FROM repair_order WHERE Repair_Order_ID = ?', [repair_order_id]);
                if (repairCheck.length === 0 || repairCheck[0].Customer_ID !== userId) {
                    return res.status(403).json({
                        success: false,
                        message: 'Access denied'
                    });
                }
            }
            else if (userRole === 'technician') {
                const [repairCheck] = await pool.execute('SELECT Technician_id FROM repair_order WHERE Repair_Order_ID = ?', [repair_order_id]);
                if (repairCheck.length === 0 || repairCheck[0].Technician_id !== userId) {
                    return res.status(403).json({
                        success: false,
                        message: 'Access denied'
                    });
                }
            }
        }
        if (product_id) {
            whereClause += ' AND ri.Product_Id = ?';
            params.push(product_id);
        }
        const [repairItems] = await pool.execute(`SELECT ri.*, 
       p.Product_Name, p.Brand, p.Price as Product_Price, p.Description,
       ro.Repair_Status, ro.Customer_ID, ro.Technician_id,
       c.Name as Customer_Name,
       t.Technician_Name
       FROM repair_item ri
       LEFT JOIN product p ON ri.Product_Id = p.Product_Id
       LEFT JOIN repair_order ro ON ri.Repair_Order_ID = ro.Repair_Order_ID
       LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
       LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
       ${whereClause}
       ORDER BY ri.Created_At DESC
       LIMIT ? OFFSET ?`, [...params, Number(limit), offset]);
        // Format currency
        const formattedItems = repairItems.map(item => ({
            ...item,
            Cost_Formatted: (0, currency_1.formatCurrency)(item.Cost),
            Total_Cost_Formatted: (0, currency_1.formatCurrency)(item.Total_Cost)
        }));
        // Get total count
        const [countResult] = await pool.execute(`SELECT COUNT(*) as total FROM repair_item ri ${whereClause}`, params);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Repair items retrieved successfully',
            data: {
                repairItems: formattedItems,
                pagination: {
                    total,
                    page: Number(page),
                    limit: Number(limit),
                    pages: Math.ceil(total / Number(limit))
                }
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get repair items error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single repair item
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        const [repairItems] = await pool.execute(`SELECT ri.*, 
       p.Product_Name, p.Brand, p.Price as Product_Price, p.Description,
       ro.Repair_Order_ID, ro.Repair_Status, ro.Customer_ID, ro.Technician_id,
       c.Name as Customer_Name,
       t.Technician_Name
       FROM repair_item ri
       LEFT JOIN product p ON ri.Product_Id = p.Product_Id
       LEFT JOIN repair_order ro ON ri.Repair_Order_ID = ro.Repair_Order_ID
       LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
       LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
       WHERE ri.Repair_Item_ID = ?`, [id]);
        const repairItem = repairItems[0];
        if (!repairItem) {
            return res.status(404).json({
                success: false,
                message: 'Repair item not found'
            });
        }
        // Check if user has access
        if (userRole === 'customer' && repairItem.Customer_ID !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        if (userRole === 'technician' && repairItem.Technician_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        const formattedItem = {
            ...repairItem,
            Cost_Formatted: (0, currency_1.formatCurrency)(repairItem.Cost),
            Total_Cost_Formatted: (0, currency_1.formatCurrency)(repairItem.Total_Cost)
        };
        const response = {
            success: true,
            message: 'Repair item retrieved successfully',
            data: formattedItem
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get repair item error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new repair item
router.post('/', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Repair_Order_ID').isInt(),
    (0, express_validator_1.body)('Product_Id').isInt(),
    (0, express_validator_1.body)('Quantity_Used').isInt({ min: 1 }),
    (0, express_validator_1.body)('Cost').isFloat({ min: 0 })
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
        const { Repair_Order_ID, Product_Id, Quantity_Used, Cost } = req.body;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Verify repair order exists and user has permission
        const [repairOrders] = await pool.execute('SELECT Repair_Order_ID, Customer_ID, Technician_id, Repair_Status FROM repair_order WHERE Repair_Order_ID = ?', [Repair_Order_ID]);
        if (repairOrders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        const repairOrder = repairOrders[0];
        // Check if user can modify this repair order
        if (userRole === 'customer' && repairOrder.Customer_ID !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        if (userRole === 'technician' && repairOrder.Technician_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Cannot add items to cancelled or completed repairs
        if (repairOrder.Repair_Status === 'cancelled' || repairOrder.Repair_Status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Cannot add items to cancelled or completed repair orders'
            });
        }
        // Verify product exists
        const [products] = await pool.execute('SELECT Product_Id, Price FROM product WHERE Product_Id = ? AND Is_Active = 1', [Product_Id]);
        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found or inactive'
            });
        }
        // Calculate total cost
        const Total_Cost = Cost * Quantity_Used;
        const [result] = await pool.execute(`INSERT INTO repair_item (Repair_Order_ID, Product_Id, Quantity_Used, Cost, Total_Cost) 
       VALUES (?, ?, ?, ?, ?)`, [Repair_Order_ID, Product_Id, Quantity_Used, Cost, Total_Cost]);
        // Update repair order actual cost
        const [repairCosts] = await pool.execute(`SELECT SUM(Total_Cost) as total_cost, 
       (SELECT Estimated_Cost FROM repair_order WHERE Repair_Order_ID = ?) as estimated_cost
       FROM repair_item WHERE Repair_Order_ID = ?`, [Repair_Order_ID, Repair_Order_ID]);
        const totalCost = repairCosts[0].total_cost || 0;
        await pool.execute('UPDATE repair_order SET Actual_Cost = ?, Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?', [totalCost, Repair_Order_ID]);
        const repairItemId = result.insertId;
        const response = {
            success: true,
            message: 'Repair item created successfully',
            data: { Repair_Item_ID: repairItemId, Total_Cost }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create repair item error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update repair item
router.put('/:id', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Quantity_Used').optional().isInt({ min: 1 }),
    (0, express_validator_1.body)('Cost').optional().isFloat({ min: 0 })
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
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const updateData = req.body;
        const pool = (0, database_1.getConnection)();
        // Get repair item with repair order info
        const [repairItems] = await pool.execute(`SELECT ri.*, ro.Repair_Order_ID, ro.Customer_ID, ro.Technician_id, ro.Repair_Status
       FROM repair_item ri
       LEFT JOIN repair_order ro ON ri.Repair_Order_ID = ro.Repair_Order_ID
       WHERE ri.Repair_Item_ID = ?`, [id]);
        if (repairItems.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair item not found'
            });
        }
        const repairItem = repairItems[0];
        // Check if user can modify this repair item
        if (userRole === 'customer' && repairItem.Customer_ID !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        if (userRole === 'technician' && repairItem.Technician_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Cannot modify items of cancelled or completed repairs
        if (repairItem.Repair_Status === 'cancelled' || repairItem.Repair_Status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Cannot modify items of cancelled or completed repair orders'
            });
        }
        // Calculate new total if quantity or cost changed
        let Total_Cost = repairItem.Total_Cost;
        const Cost = updateData.Cost !== undefined ? updateData.Cost : repairItem.Cost;
        const Quantity_Used = updateData.Quantity_Used !== undefined ? updateData.Quantity_Used : repairItem.Quantity_Used;
        if (updateData.Cost !== undefined || updateData.Quantity_Used !== undefined) {
            Total_Cost = Cost * Quantity_Used;
            updateData.Total_Cost = Total_Cost;
        }
        // Remove undefined values
        const filteredData = Object.fromEntries(Object.entries(updateData).filter(([_, value]) => value !== undefined));
        if (Object.keys(filteredData).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }
        const setClause = Object.keys(filteredData).map(key => `${key} = ?`).join(', ');
        const values = Object.values(filteredData);
        values.push(id);
        await pool.execute(`UPDATE repair_item SET ${setClause} WHERE Repair_Item_ID = ?`, values);
        // Update repair order actual cost
        const [repairCosts] = await pool.execute('SELECT SUM(Total_Cost) as total_cost FROM repair_item WHERE Repair_Order_ID = ?', [repairItem.Repair_Order_ID]);
        const totalCost = repairCosts[0].total_cost || 0;
        await pool.execute('UPDATE repair_order SET Actual_Cost = ?, Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?', [totalCost, repairItem.Repair_Order_ID]);
        const response = {
            success: true,
            message: 'Repair item updated successfully',
            data: { Total_Cost }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update repair item error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete repair item
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Get repair item with repair order info
        const [repairItems] = await pool.execute(`SELECT ri.*, ro.Repair_Order_ID, ro.Customer_ID, ro.Technician_id, ro.Repair_Status
       FROM repair_item ri
       LEFT JOIN repair_order ro ON ri.Repair_Order_ID = ro.Repair_Order_ID
       WHERE ri.Repair_Item_ID = ?`, [id]);
        if (repairItems.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair item not found'
            });
        }
        const repairItem = repairItems[0];
        // Check if user can delete this repair item
        if (userRole === 'customer' && repairItem.Customer_ID !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        if (userRole === 'technician' && repairItem.Technician_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Cannot delete items of cancelled or completed repairs
        if (repairItem.Repair_Status === 'cancelled' || repairItem.Repair_Status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete items of cancelled or completed repair orders'
            });
        }
        await pool.execute('DELETE FROM repair_item WHERE Repair_Item_ID = ?', [id]);
        // Update repair order actual cost
        const [repairCosts] = await pool.execute('SELECT SUM(Total_Cost) as total_cost FROM repair_item WHERE Repair_Order_ID = ?', [repairItem.Repair_Order_ID]);
        const totalCost = repairCosts[0].total_cost || 0;
        await pool.execute('UPDATE repair_order SET Actual_Cost = ?, Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?', [totalCost, repairItem.Repair_Order_ID]);
        const response = {
            success: true,
            message: 'Repair item deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete repair item error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=repairitems.js.map