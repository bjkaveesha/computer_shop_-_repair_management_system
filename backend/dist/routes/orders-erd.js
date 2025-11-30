"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const auth_1 = require("../middleware/auth");
const models_1 = require("../models");
const router = express_1.default.Router();
// Get all orders (admin/technician) or customer's orders
router.get('/', auth_1.authenticateToken, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const userRole = req.user?.role;
        const userId = req.user?.id;
        let whereClause = {};
        // Filter by status if provided
        if (status) {
            whereClause.order_status = status;
        }
        // If customer, only show their orders
        if (userRole === 'customer') {
            whereClause.custome_id = userId;
        }
        const orders = await models_1.Order.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: models_1.Customer,
                    as: 'customer',
                    attributes: ['customer_Id', 'Name', 'Contact_number', 'email']
                },
                {
                    model: models_1.Product,
                    as: 'product',
                    attributes: ['Product_Id', 'Product_Name', 'Price', 'Brand']
                }
            ],
            limit: Number(limit),
            offset: Number(offset),
            order: [['Created_At', 'DESC']]
        });
        const response = {
            success: true,
            message: 'Orders retrieved successfully',
            data: {
                orders: orders.rows,
                pagination: {
                    total: orders.count,
                    page: Number(page),
                    limit: Number(limit),
                    pages: Math.ceil(orders.count / Number(limit))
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
        const order = await models_1.Order.findByPk(id, {
            include: [
                {
                    model: models_1.Customer,
                    as: 'customer',
                    attributes: ['customer_Id', 'Name', 'Contact_number', 'email', 'Address']
                },
                {
                    model: models_1.Product,
                    as: 'product',
                    attributes: ['Product_Id', 'Product_Name', 'Price', 'Brand', 'Description']
                }
            ]
        });
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        // Check if customer can access this order
        if (userRole === 'customer' && order.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        const response = {
            success: true,
            message: 'Order retrieved successfully',
            data: order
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
// Create order
router.post('/', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Product_Id').isNumeric(),
    (0, express_validator_1.body)('Quantity').isInt({ min: 1 }),
    (0, express_validator_1.body)('Shipping_Address').notEmpty().trim(),
    (0, express_validator_1.body)('Payment_Method').notEmpty().trim()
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
        const { Product_Id, Quantity, Shipping_Address, Payment_Method, Notes } = req.body;
        const customerId = req.user?.id;
        // Get product details
        const product = await models_1.Product.findByPk(Product_Id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        // Check stock availability
        if (product.Quantity < Quantity) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient stock'
            });
        }
        // Calculate total amount
        const totalAmount = product.Price * Quantity;
        // Create order
        const order = await models_1.Order.create({
            custome_id: customerId,
            Product_Id,
            Total_amount: totalAmount,
            Product_Name: product.Product_Name,
            Quantity,
            Shipping_Address,
            Payment_Method,
            Notes
        });
        // Create order details
        await models_1.OrderDetails.create({
            Product_Id,
            Order_Id: order.order_id,
            Unit_price: product.Price,
            Quantity,
            Total_Price: totalAmount
        });
        // Update product stock
        await product.update({
            Quantity: product.Quantity - Quantity
        });
        const response = {
            success: true,
            message: 'Order created successfully',
            data: order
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
// Update order status (admin/technician only)
router.put('/:id/status', auth_1.authenticateToken, [
    (0, express_validator_1.body)('order_status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])
], async (req, res) => {
    try {
        // Check if user is admin or technician
        if (!['admin', 'technician'].includes(req.user?.role || '')) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin or technician role required.'
            });
        }
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }
        const { id } = req.params;
        const { order_status, Notes } = req.body;
        const order = await models_1.Order.findByPk(id);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        await order.update({
            order_status,
            Notes: Notes || order.Notes
        });
        const response = {
            success: true,
            message: 'Order status updated successfully',
            data: order
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Cancel order (customer only)
router.put('/:id/cancel', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const order = await models_1.Order.findByPk(id);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        // Check if customer can cancel this order
        if (order.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Check if order can be cancelled
        if (['shipped', 'delivered', 'cancelled'].includes(order.order_status || '')) {
            return res.status(400).json({
                success: false,
                message: 'Order cannot be cancelled'
            });
        }
        await order.update({ order_status: 'cancelled' });
        // Restore product stock
        if (order.Product_Id && order.Quantity) {
            const product = await models_1.Product.findByPk(order.Product_Id);
            if (product) {
                await product.update({
                    Quantity: product.Quantity + order.Quantity
                });
            }
        }
        const response = {
            success: true,
            message: 'Order cancelled successfully',
            data: order
        };
        res.json(response);
    }
    catch (error) {
        console.error('Cancel order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get order details
router.get('/:id/details', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const order = await models_1.Order.findByPk(id);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        // Check access
        if (userRole === 'customer' && order.custome_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        const orderDetails = await models_1.OrderDetails.findAll({
            where: { Order_Id: id },
            include: [
                {
                    model: models_1.Product,
                    as: 'product',
                    attributes: ['Product_Id', 'Product_Name', 'Price', 'Brand', 'Description']
                }
            ]
        });
        const response = {
            success: true,
            message: 'Order details retrieved successfully',
            data: {
                order,
                details: orderDetails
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
exports.default = router;
//# sourceMappingURL=orders-erd.js.map