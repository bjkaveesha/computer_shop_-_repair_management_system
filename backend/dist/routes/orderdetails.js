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
// Get all order details (with optional filters)
router.get('/', auth_1.authenticateToken, [
    (0, express_validator_1.query)('order_id').optional().isInt(),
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
        const { order_id, product_id, page = 1, limit = 10 } = req.query;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        let whereClause = 'WHERE 1=1';
        const params = [];
        if (order_id) {
            whereClause += ' AND od.Order_Id = ?';
            params.push(order_id);
            // If customer, verify they own this order
            if (userRole === 'customer') {
                const [orderCheck] = await pool.execute('SELECT custome_id FROM `order` WHERE order_id = ?', [order_id]);
                if (orderCheck.length === 0 || orderCheck[0].custome_id !== userId) {
                    return res.status(403).json({
                        success: false,
                        message: 'Access denied'
                    });
                }
            }
        }
        if (product_id) {
            whereClause += ' AND od.Product_Id = ?';
            params.push(product_id);
        }
        const [orderDetails] = await pool.execute(`SELECT od.*, 
       p.Product_Name, p.Brand, p.Price as Product_Price, p.Description,
       o.order_status, o.order_date, o.Total_amount as Order_Total
       FROM orderdetails od
       LEFT JOIN product p ON od.Product_Id = p.Product_Id
       LEFT JOIN \`order\` o ON od.Order_Id = o.order_id
       ${whereClause}
       ORDER BY od.Created_At DESC
       LIMIT ? OFFSET ?`, [...params, Number(limit), offset]);
        // Format currency
        const formattedDetails = orderDetails.map(detail => ({
            ...detail,
            Unit_price_Formatted: (0, currency_1.formatCurrency)(detail.Unit_price),
            Total_Price_Formatted: (0, currency_1.formatCurrency)(detail.Total_Price),
            Order_Total_Formatted: (0, currency_1.formatCurrency)(detail.Order_Total)
        }));
        // Get total count
        const [countResult] = await pool.execute(`SELECT COUNT(*) as total FROM orderdetails od ${whereClause}`, params);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Order details retrieved successfully',
            data: {
                orderDetails: formattedDetails,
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
        console.error('Get order details error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single order detail
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        const [orderDetails] = await pool.execute(`SELECT od.*, 
       p.Product_Name, p.Brand, p.Price as Product_Price, p.Description,
       o.order_id, o.order_status, o.order_date, o.custome_id, o.Total_amount as Order_Total,
       c.Name as Customer_Name
       FROM orderdetails od
       LEFT JOIN product p ON od.Product_Id = p.Product_Id
       LEFT JOIN \`order\` o ON od.Order_Id = o.order_id
       LEFT JOIN customer c ON o.custome_id = c.customer_Id
       WHERE od.orderDetail_id = ?`, [id]);
        const orderDetail = orderDetails[0];
        if (!orderDetail) {
            return res.status(404).json({
                success: false,
                message: 'Order detail not found'
            });
        }
        // Check if customer can access this order detail
        if (userRole === 'customer' && orderDetail.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        const formattedDetail = {
            ...orderDetail,
            Unit_price_Formatted: (0, currency_1.formatCurrency)(orderDetail.Unit_price),
            Total_Price_Formatted: (0, currency_1.formatCurrency)(orderDetail.Total_Price),
            Order_Total_Formatted: (0, currency_1.formatCurrency)(orderDetail.Order_Total)
        };
        const response = {
            success: true,
            message: 'Order detail retrieved successfully',
            data: formattedDetail
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get order detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new order detail
router.post('/', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Order_Id').isInt(),
    (0, express_validator_1.body)('Product_Id').isInt(),
    (0, express_validator_1.body)('Unit_price').isFloat({ min: 0 }),
    (0, express_validator_1.body)('Quantity').isInt({ min: 1 })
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
        const { Order_Id, Product_Id, Unit_price, Quantity } = req.body;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Verify order exists and user has permission
        const [orders] = await pool.execute('SELECT order_id, custome_id, order_status FROM `order` WHERE order_id = ?', [Order_Id]);
        if (orders.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        const order = orders[0];
        // Check if user can modify this order
        if (userRole === 'customer' && order.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Cannot add details to cancelled or delivered orders
        if (order.order_status === 'cancelled' || order.order_status === 'delivered') {
            return res.status(400).json({
                success: false,
                message: 'Cannot add items to cancelled or delivered orders'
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
        // Calculate total price
        const Total_Price = Unit_price * Quantity;
        const [result] = await pool.execute(`INSERT INTO orderdetails (Order_Id, Product_Id, Unit_price, Quantity, Total_Price) 
       VALUES (?, ?, ?, ?, ?)`, [Order_Id, Product_Id, Unit_price, Quantity, Total_Price]);
        // Update order total
        const [orderTotals] = await pool.execute('SELECT SUM(Total_Price) as new_total FROM orderdetails WHERE Order_Id = ?', [Order_Id]);
        const newTotal = orderTotals[0].new_total || 0;
        await pool.execute('UPDATE `order` SET Total_amount = ?, Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?', [newTotal, Order_Id]);
        const orderDetailId = result.insertId;
        const response = {
            success: true,
            message: 'Order detail created successfully',
            data: { orderDetail_id: orderDetailId, Total_Price }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create order detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update order detail
router.put('/:id', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Unit_price').optional().isFloat({ min: 0 }),
    (0, express_validator_1.body)('Quantity').optional().isInt({ min: 1 })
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
        // Get order detail with order info
        const [orderDetails] = await pool.execute(`SELECT od.*, o.order_id, o.custome_id, o.order_status
       FROM orderdetails od
       LEFT JOIN \`order\` o ON od.Order_Id = o.order_id
       WHERE od.orderDetail_id = ?`, [id]);
        if (orderDetails.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order detail not found'
            });
        }
        const orderDetail = orderDetails[0];
        // Check if user can modify this order detail
        if (userRole === 'customer' && orderDetail.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Cannot modify details of cancelled or delivered orders
        if (orderDetail.order_status === 'cancelled' || orderDetail.order_status === 'delivered') {
            return res.status(400).json({
                success: false,
                message: 'Cannot modify details of cancelled or delivered orders'
            });
        }
        // Calculate new total if quantity or price changed
        let Total_Price = orderDetail.Total_Price;
        const Unit_price = updateData.Unit_price !== undefined ? updateData.Unit_price : orderDetail.Unit_price;
        const Quantity = updateData.Quantity !== undefined ? updateData.Quantity : orderDetail.Quantity;
        if (updateData.Unit_price !== undefined || updateData.Quantity !== undefined) {
            Total_Price = Unit_price * Quantity;
            updateData.Total_Price = Total_Price;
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
        await pool.execute(`UPDATE orderdetails SET ${setClause} WHERE orderDetail_id = ?`, values);
        // Update order total
        const [orderTotals] = await pool.execute('SELECT SUM(Total_Price) as new_total FROM orderdetails WHERE Order_Id = ?', [orderDetail.Order_Id]);
        const newTotal = orderTotals[0].new_total || 0;
        await pool.execute('UPDATE `order` SET Total_amount = ?, Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?', [newTotal, orderDetail.Order_Id]);
        const response = {
            success: true,
            message: 'Order detail updated successfully',
            data: { Total_Price }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update order detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete order detail
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Get order detail with order info
        const [orderDetails] = await pool.execute(`SELECT od.*, o.order_id, o.custome_id, o.order_status
       FROM orderdetails od
       LEFT JOIN \`order\` o ON od.Order_Id = o.order_id
       WHERE od.orderDetail_id = ?`, [id]);
        if (orderDetails.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order detail not found'
            });
        }
        const orderDetail = orderDetails[0];
        // Check if user can delete this order detail
        if (userRole === 'customer' && orderDetail.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Cannot delete details of cancelled or delivered orders
        if (orderDetail.order_status === 'cancelled' || orderDetail.order_status === 'delivered') {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete details of cancelled or delivered orders'
            });
        }
        await pool.execute('DELETE FROM orderdetails WHERE orderDetail_id = ?', [id]);
        // Update order total
        const [orderTotals] = await pool.execute('SELECT SUM(Total_Price) as new_total FROM orderdetails WHERE Order_Id = ?', [orderDetail.Order_Id]);
        const newTotal = orderTotals[0].new_total || 0;
        await pool.execute('UPDATE `order` SET Total_amount = ?, Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?', [newTotal, orderDetail.Order_Id]);
        const response = {
            success: true,
            message: 'Order detail deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete order detail error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=orderdetails.js.map