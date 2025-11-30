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
// Get all orders
router.get('/', auth_1.authenticateToken, [
    (0, express_validator_1.query)('status').optional().isString(),
    (0, express_validator_1.query)('customer_id').optional().isInt(),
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
        const { status, customer_id, page = 1, limit = 10 } = req.query;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        let whereClause = 'WHERE 1=1';
        const params = [];
        // If customer, only show their orders
        if (userRole === 'customer') {
            whereClause += ' AND o.custome_id = ?';
            params.push(userId);
        }
        else if (customer_id) {
            whereClause += ' AND o.custome_id = ?';
            params.push(customer_id);
        }
        if (status) {
            whereClause += ' AND o.order_status = ?';
            params.push(status);
        }
        const [orders] = await pool.execute(`SELECT o.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email,
       p.Product_Name, p.Brand, p.Price as Product_Price,
       (SELECT COUNT(*) FROM orderdetails od WHERE od.Order_Id = o.order_id) as Item_Count
       FROM \`order\` o
       LEFT JOIN customer c ON o.custome_id = c.customer_Id
       LEFT JOIN product p ON o.Product_Id = p.Product_Id
       ${whereClause}
       ORDER BY o.Created_At DESC
       LIMIT ? OFFSET ?`, [...params, Number(limit), offset]);
        // Format currency
        const formattedOrders = orders.map(order => ({
            ...order,
            Total_amount_Formatted: (0, currency_1.formatCurrency)(order.Total_amount)
        }));
        // Get total count
        const [countResult] = await pool.execute(`SELECT COUNT(*) as total FROM \`order\` o ${whereClause}`, params);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Orders retrieved successfully',
            data: {
                orders: formattedOrders,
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
        console.error('Get orders error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single order
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        let whereClause = 'WHERE o.order_id = ?';
        const params = [id];
        // If customer, verify they own this order
        if (userRole === 'customer') {
            whereClause += ' AND o.custome_id = ?';
            params.push(userId);
        }
        const [orders] = await pool.execute(`SELECT o.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email, c.Address as Customer_Address,
       p.Product_Name, p.Brand, p.Price as Product_Price, p.Description as Product_Description
       FROM \`order\` o
       LEFT JOIN customer c ON o.custome_id = c.customer_Id
       LEFT JOIN product p ON o.Product_Id = p.Product_Id
       ${whereClause}`, params);
        const order = orders[0];
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        // Get order details
        const [orderDetails] = await pool.execute(`SELECT od.*, p.Product_Name, p.Brand, p.Price as Product_Price
       FROM orderdetails od
       LEFT JOIN product p ON od.Product_Id = p.Product_Id
       WHERE od.Order_Id = ?`, [id]);
        const formattedOrder = {
            ...order,
            Total_amount_Formatted: (0, currency_1.formatCurrency)(order.Total_amount),
            orderDetails: orderDetails.map(od => ({
                ...od,
                Unit_price_Formatted: (0, currency_1.formatCurrency)(od.Unit_price),
                Total_Price_Formatted: (0, currency_1.formatCurrency)(od.Total_Price)
            }))
        };
        const response = {
            success: true,
            message: 'Order retrieved successfully',
            data: formattedOrder
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new order
router.post('/', auth_1.authenticateToken, [
    (0, express_validator_1.body)('custome_id').optional().isInt(),
    (0, express_validator_1.body)('Product_Id').optional().isInt(),
    (0, express_validator_1.body)('Total_amount').isFloat({ min: 0 }),
    (0, express_validator_1.body)('Quantity').optional().isInt({ min: 1 }),
    (0, express_validator_1.body)('Product_Name').optional().isString(),
    (0, express_validator_1.body)('Shipping_Address').optional().isString(),
    (0, express_validator_1.body)('Billing_Address').optional().isString(),
    (0, express_validator_1.body)('Payment_Method').optional().isString(),
    (0, express_validator_1.body)('Payment_Status').optional().isIn(['pending', 'paid', 'failed', 'refunded']),
    (0, express_validator_1.body)('Notes').optional().isString(),
    (0, express_validator_1.body)('order_status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])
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
        const { custome_id, Product_Id, Total_amount, Quantity, Product_Name, Shipping_Address, Billing_Address, Payment_Method, Payment_Status, Notes, order_status } = req.body;
        const pool = (0, database_1.getConnection)();
        const customerId = custome_id || (req.user?.role === 'customer' ? req.user?.id : null);
        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: 'Customer ID is required'
            });
        }
        // Verify customer exists
        const [customers] = await pool.execute('SELECT customer_Id FROM customer WHERE customer_Id = ?', [customerId]);
        if (customers.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        const [result] = await pool.execute(`INSERT INTO \`order\` (custome_id, Product_Id, Total_amount, Quantity, Product_Name, 
                             Shipping_Address, Billing_Address, Payment_Method, Payment_Status, 
                             Notes, order_status, order_date) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`, [customerId, Product_Id, Total_amount, Quantity, Product_Name, Shipping_Address,
            Billing_Address, Payment_Method, Payment_Status || 'pending', Notes,
            order_status || 'pending']);
        const orderId = result.insertId;
        const response = {
            success: true,
            message: 'Order created successfully',
            data: { order_id: orderId }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update order
router.put('/:id', auth_1.authenticateToken, [
    (0, express_validator_1.body)('order_status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
    (0, express_validator_1.body)('Total_amount').optional().isFloat({ min: 0 }),
    (0, express_validator_1.body)('Quantity').optional().isInt({ min: 1 }),
    (0, express_validator_1.body)('Shipping_Address').optional().isString(),
    (0, express_validator_1.body)('Billing_Address').optional().isString(),
    (0, express_validator_1.body)('Payment_Method').optional().isString(),
    (0, express_validator_1.body)('Payment_Status').optional().isIn(['pending', 'paid', 'failed', 'refunded']),
    (0, express_validator_1.body)('Notes').optional().isString()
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
        // Check if order exists and user has permission
        let whereClause = 'WHERE order_id = ?';
        const checkParams = [id];
        if (userRole === 'customer') {
            whereClause += ' AND custome_id = ?';
            checkParams.push(userId);
        }
        const [existingOrders] = await pool.execute(`SELECT order_id, custome_id FROM \`order\` ${whereClause}`, checkParams);
        if (existingOrders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found or access denied'
            });
        }
        // Customers can only update certain fields
        if (userRole === 'customer') {
            const allowedFields = ['Shipping_Address', 'Billing_Address', 'Notes'];
            const restrictedFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
            if (restrictedFields.length > 0) {
                return res.status(403).json({
                    success: false,
                    message: 'You can only update shipping address, billing address, and notes'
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
        await pool.execute(`UPDATE \`order\` SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?`, values);
        const response = {
            success: true,
            message: 'Order updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete order (Admin only, or customer can cancel pending orders)
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Check if order exists and user has permission
        let whereClause = 'WHERE order_id = ?';
        const checkParams = [id];
        if (userRole === 'customer') {
            whereClause += ' AND custome_id = ? AND order_status = ?';
            checkParams.push(userId, 'pending');
        }
        const [existingOrders] = await pool.execute(`SELECT order_id, order_status FROM \`order\` ${whereClause}`, checkParams);
        if (existingOrders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found or cannot be deleted'
            });
        }
        // Customers can only cancel pending orders
        if (userRole === 'customer') {
            await pool.execute(`UPDATE \`order\` SET order_status = 'cancelled', Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?`, [id]);
        }
        else {
            // Admin can delete orders (but usually soft delete by cancelling)
            await pool.execute(`UPDATE \`order\` SET order_status = 'cancelled', Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?`, [id]);
        }
        const response = {
            success: true,
            message: userRole === 'customer' ? 'Order cancelled successfully' : 'Order deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=orders.js.map