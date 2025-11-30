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
// Get all repair orders
router.get('/', auth_1.authenticateToken, [
    (0, express_validator_1.query)('status').optional().isString(),
    (0, express_validator_1.query)('customer_id').optional().isInt(),
    (0, express_validator_1.query)('technician_id').optional().isInt(),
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
        const { status, customer_id, technician_id, page = 1, limit = 10 } = req.query;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        let whereClause = 'WHERE 1=1';
        const params = [];
        // If customer, only show their repair orders
        if (userRole === 'customer') {
            whereClause += ' AND ro.Customer_ID = ?';
            params.push(userId);
        }
        else if (customer_id) {
            whereClause += ' AND ro.Customer_ID = ?';
            params.push(customer_id);
        }
        // If technician, only show their assigned repair orders
        if (userRole === 'technician') {
            whereClause += ' AND ro.Technician_id = ?';
            params.push(userId);
        }
        else if (technician_id) {
            whereClause += ' AND ro.Technician_id = ?';
            params.push(technician_id);
        }
        if (status) {
            whereClause += ' AND ro.Repair_Status = ?';
            params.push(status);
        }
        const [repairOrders] = await pool.execute(`SELECT ro.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email,
       t.Technician_Name, t.Contact_Number as Technician_Contact, t.Email_Address as Technician_Email,
       (SELECT COUNT(*) FROM repair_item WHERE Repair_Order_ID = ro.Repair_Order_ID) as Item_Count,
       (SELECT SUM(Total_Cost) FROM repair_item WHERE Repair_Order_ID = ro.Repair_Order_ID) as Items_Total_Cost
       FROM repair_order ro
       LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
       LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
       ${whereClause}
       ORDER BY ro.Created_At DESC
       LIMIT ? OFFSET ?`, [...params, Number(limit), offset]);
        // Format currency
        const formattedOrders = repairOrders.map(order => ({
            ...order,
            Estimated_Cost_Formatted: order.Estimated_Cost ? (0, currency_1.formatCurrency)(order.Estimated_Cost) : null,
            Actual_Cost_Formatted: order.Actual_Cost ? (0, currency_1.formatCurrency)(order.Actual_Cost) : null,
            Items_Total_Cost_Formatted: order.Items_Total_Cost ? (0, currency_1.formatCurrency)(order.Items_Total_Cost) : null
        }));
        // Get total count
        const [countResult] = await pool.execute(`SELECT COUNT(*) as total FROM repair_order ro ${whereClause}`, params);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Repair orders retrieved successfully',
            data: {
                repairOrders: formattedOrders,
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
        console.error('Get repair orders error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single repair order
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        let whereClause = 'WHERE ro.Repair_Order_ID = ?';
        const params = [id];
        // If customer, verify they own this repair order
        if (userRole === 'customer') {
            whereClause += ' AND ro.Customer_ID = ?';
            params.push(userId);
        }
        // If technician, verify they are assigned to this repair order
        if (userRole === 'technician') {
            whereClause += ' AND ro.Technician_id = ?';
            params.push(userId);
        }
        const [repairOrders] = await pool.execute(`SELECT ro.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email, c.Address as Customer_Address,
       t.Technician_Name, t.Contact_Number as Technician_Contact, t.Email_Address as Technician_Email
       FROM repair_order ro
       LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
       LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
       ${whereClause}`, params);
        const repairOrder = repairOrders[0];
        if (!repairOrder) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        // Get repair items
        const [repairItems] = await pool.execute(`SELECT ri.*, p.Product_Name, p.Brand, p.Price as Product_Price
       FROM repair_item ri
       LEFT JOIN product p ON ri.Product_Id = p.Product_Id
       WHERE ri.Repair_Order_ID = ?`, [id]);
        const formattedOrder = {
            ...repairOrder,
            Estimated_Cost_Formatted: repairOrder.Estimated_Cost ? (0, currency_1.formatCurrency)(repairOrder.Estimated_Cost) : null,
            Actual_Cost_Formatted: repairOrder.Actual_Cost ? (0, currency_1.formatCurrency)(repairOrder.Actual_Cost) : null,
            repairItems: repairItems.map(item => ({
                ...item,
                Cost_Formatted: (0, currency_1.formatCurrency)(item.Cost),
                Total_Cost_Formatted: (0, currency_1.formatCurrency)(item.Total_Cost)
            }))
        };
        const response = {
            success: true,
            message: 'Repair order retrieved successfully',
            data: formattedOrder
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get repair order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update repair order
router.put('/:id', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Repair_Status').optional().isIn(['pending', 'in_progress', 'completed', 'cancelled']),
    (0, express_validator_1.body)('Technician_id').optional().isInt(),
    (0, express_validator_1.body)('Device_Name').optional().isString(),
    (0, express_validator_1.body)('Device_Serial_No').optional().isString(),
    (0, express_validator_1.body)('Repair_Description').optional().isString(),
    (0, express_validator_1.body)('Status_Update').optional().isString(),
    (0, express_validator_1.body)('Estimated_Cost').optional().isFloat({ min: 0 }),
    (0, express_validator_1.body)('Actual_Cost').optional().isFloat({ min: 0 }),
    (0, express_validator_1.body)('Warranty_Period').optional().isInt({ min: 0 })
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
        // Check if repair order exists and user has permission
        let whereClause = 'WHERE Repair_Order_ID = ?';
        const checkParams = [id];
        if (userRole === 'customer') {
            whereClause += ' AND Customer_ID = ?';
            checkParams.push(userId);
        }
        if (userRole === 'technician') {
            whereClause += ' AND Technician_id = ?';
            checkParams.push(userId);
        }
        const [existingOrders] = await pool.execute(`SELECT Repair_Order_ID, Customer_ID, Technician_id, Repair_Status FROM repair_order ${whereClause}`, checkParams);
        if (existingOrders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found or access denied'
            });
        }
        const repairOrder = existingOrders[0];
        // Customers can only update certain fields
        if (userRole === 'customer') {
            const allowedFields = ['Repair_Description', 'Status_Update'];
            const restrictedFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
            if (restrictedFields.length > 0) {
                return res.status(403).json({
                    success: false,
                    message: 'You can only update repair description and status update'
                });
            }
        }
        // Technicians can update status and actual cost
        if (userRole === 'technician') {
            const allowedFields = ['Repair_Status', 'Status_Update', 'Actual_Cost', 'Repair_Description'];
            const restrictedFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
            if (restrictedFields.length > 0 && restrictedFields[0] !== 'Warranty_Period') {
                return res.status(403).json({
                    success: false,
                    message: 'You can only update repair status, status update, actual cost, and repair description'
                });
            }
        }
        // Verify technician exists if assigning
        if (updateData.Technician_id) {
            const [technicians] = await pool.execute('SELECT Technician_Id FROM technician WHERE Technician_Id = ? AND Is_Active = 1', [updateData.Technician_id]);
            if (technicians.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Technician not found or inactive'
                });
            }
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
        await pool.execute(`UPDATE repair_order SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?`, values);
        const response = {
            success: true,
            message: 'Repair order updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update repair order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete repair order (Admin only, or customer can cancel pending orders)
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Check if repair order exists and user has permission
        let whereClause = 'WHERE Repair_Order_ID = ?';
        const checkParams = [id];
        if (userRole === 'customer') {
            whereClause += ' AND Customer_ID = ? AND Repair_Status = ?';
            checkParams.push(userId, 'pending');
        }
        const [existingOrders] = await pool.execute(`SELECT Repair_Order_ID, Repair_Status FROM repair_order ${whereClause}`, checkParams);
        if (existingOrders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found or cannot be deleted'
            });
        }
        // Only admin can actually delete, customers can only cancel
        if (userRole === 'customer') {
            await pool.execute(`UPDATE repair_order SET Repair_Status = 'cancelled', Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?`, [id]);
        }
        else if (userRole === 'admin') {
            // Check if repair order has items
            const [items] = await pool.execute('SELECT COUNT(*) as count FROM repair_item WHERE Repair_Order_ID = ?', [id]);
            if (items[0].count > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Cannot delete repair order with items. Cancel it instead.'
                });
            }
            await pool.execute('DELETE FROM repair_order WHERE Repair_Order_ID = ?', [id]);
        }
        else {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        const response = {
            success: true,
            message: userRole === 'customer' ? 'Repair order cancelled successfully' : 'Repair order deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete repair order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=repairorders.js.map