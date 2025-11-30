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
// Get all repair orders
router.get('/', auth_1.authenticateToken, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const userRole = req.user?.role;
        const userId = req.user?.id;
        let whereClause = {};
        // Filter by status if provided
        if (status) {
            whereClause.Repair_Status = status;
        }
        // If customer, only show their repair orders
        if (userRole === 'customer') {
            whereClause.Customer_ID = userId;
        }
        // If technician, only show their assigned repair orders
        if (userRole === 'technician') {
            whereClause.Technician_id = userId;
        }
        const repairOrders = await models_1.RepairOrder.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: models_1.Customer,
                    as: 'customer',
                    attributes: ['customer_Id', 'Name', 'Contact_number', 'email']
                },
                {
                    model: models_1.Technician,
                    as: 'technician',
                    attributes: ['Technician_Id', 'Technician_Name', 'Contact_Number', 'Email_Address']
                }
            ],
            limit: Number(limit),
            offset: Number(offset),
            order: [['Created_At', 'DESC']]
        });
        const response = {
            success: true,
            message: 'Repair orders retrieved successfully',
            data: {
                repairOrders: repairOrders.rows,
                pagination: {
                    total: repairOrders.count,
                    page: Number(page),
                    limit: Number(limit),
                    pages: Math.ceil(repairOrders.count / Number(limit))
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
        const repairOrder = await models_1.RepairOrder.findByPk(id, {
            include: [
                {
                    model: models_1.Customer,
                    as: 'customer',
                    attributes: ['customer_Id', 'Name', 'Contact_number', 'email', 'Address']
                },
                {
                    model: models_1.Technician,
                    as: 'technician',
                    attributes: ['Technician_Id', 'Technician_Name', 'Contact_Number', 'Email_Address', 'Job_Role']
                }
            ]
        });
        if (!repairOrder) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        // Check access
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
        const response = {
            success: true,
            message: 'Repair order retrieved successfully',
            data: repairOrder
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
// Create repair order
router.post('/', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Device_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Repair_Description').notEmpty().trim(),
    (0, express_validator_1.body)('Device_Serial_No').optional().trim(),
    (0, express_validator_1.body)('Estimated_Cost').optional().isNumeric()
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
        const { Device_Name, Repair_Description, Device_Serial_No, Estimated_Cost } = req.body;
        const customerId = req.user?.id;
        const repairOrder = await models_1.RepairOrder.create({
            Customer_ID: customerId,
            Device_Name,
            Repair_Description,
            Device_Serial_No,
            Estimated_Cost
        });
        const response = {
            success: true,
            message: 'Repair order created successfully',
            data: repairOrder
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create repair order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update repair order status
router.put('/:id/status', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Repair_Status').isIn(['pending', 'in_progress', 'completed', 'cancelled']),
    (0, express_validator_1.body)('Status_Update').optional().trim(),
    (0, express_validator_1.body)('Actual_Cost').optional().isNumeric()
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
        const { Repair_Status, Status_Update, Actual_Cost } = req.body;
        const userRole = req.user?.role;
        const repairOrder = await models_1.RepairOrder.findByPk(id);
        if (!repairOrder) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        // Check access
        if (userRole === 'customer' && repairOrder.Customer_ID !== req.user?.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        if (userRole === 'technician' && repairOrder.Technician_id !== req.user?.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        await repairOrder.update({
            Repair_Status,
            Status_Update: Status_Update || repairOrder.Status_Update,
            Actual_Cost: Actual_Cost || repairOrder.Actual_Cost
        });
        const response = {
            success: true,
            message: 'Repair order status updated successfully',
            data: repairOrder
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update repair order status error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Assign technician to repair order (admin only)
router.put('/:id/assign', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Technician_id').isNumeric()
], async (req, res) => {
    try {
        // Check if user is admin
        if (req.user?.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin role required.'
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
        const { Technician_id } = req.body;
        const repairOrder = await models_1.RepairOrder.findByPk(id);
        if (!repairOrder) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        // Verify technician exists
        const technician = await models_1.Technician.findByPk(Technician_id);
        if (!technician) {
            return res.status(404).json({
                success: false,
                message: 'Technician not found'
            });
        }
        await repairOrder.update({ Technician_id });
        const response = {
            success: true,
            message: 'Technician assigned successfully',
            data: repairOrder
        };
        res.json(response);
    }
    catch (error) {
        console.error('Assign technician error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Add repair items (technician only)
router.post('/:id/items', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Product_Id').isNumeric(),
    (0, express_validator_1.body)('Quantity_Used').isInt({ min: 1 }),
    (0, express_validator_1.body)('Cost').isNumeric()
], async (req, res) => {
    try {
        // Check if user is technician
        if (req.user?.role !== 'technician') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Technician role required.'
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
        const { Product_Id, Quantity_Used, Cost } = req.body;
        const repairOrder = await models_1.RepairOrder.findByPk(id);
        if (!repairOrder) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        // Check if technician is assigned to this repair order
        if (repairOrder.Technician_id !== req.user?.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        // Verify product exists
        const product = await models_1.Product.findByPk(Product_Id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        const totalCost = Cost * Quantity_Used;
        const repairItem = await models_1.RepairItem.create({
            Repair_Order_ID: parseInt(id),
            Product_Id,
            Quantity_Used,
            Cost,
            Total_Cost: totalCost
        });
        const response = {
            success: true,
            message: 'Repair item added successfully',
            data: repairItem
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Add repair item error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get repair order items
router.get('/:id/items', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const repairOrder = await models_1.RepairOrder.findByPk(id);
        if (!repairOrder) {
            return res.status(404).json({
                success: false,
                message: 'Repair order not found'
            });
        }
        // Check access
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
        const repairItems = await models_1.RepairItem.findAll({
            where: { Repair_Order_ID: id },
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
            message: 'Repair items retrieved successfully',
            data: repairItems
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
exports.default = router;
//# sourceMappingURL=repairs-erd.js.map