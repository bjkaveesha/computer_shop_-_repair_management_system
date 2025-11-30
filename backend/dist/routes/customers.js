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
// Get all customers (Admin only)
router.get('/', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        const [customers] = await pool.execute(`SELECT c.*, u.email, u.is_active as user_active, u.created_at as user_created
       FROM customers c 
       JOIN users u ON c.user_id = u.id 
       ORDER BY c.created_at DESC`);
        const response = {
            success: true,
            message: 'Customers retrieved successfully',
            data: customers
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get customers error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single customer
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        // Check if user can access this customer data
        if (userRole !== 'admin') {
            const [customerCheck] = await pool.execute('SELECT user_id FROM customers WHERE id = ?', [id]);
            if (customerCheck.length === 0 || customerCheck[0].user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }
        const [customers] = await pool.execute(`SELECT c.*, u.email, u.is_active as user_active
       FROM customers c 
       JOIN users u ON c.user_id = u.id 
       WHERE c.id = ?`, [id]);
        const customer = customers[0];
        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        const response = {
            success: true,
            message: 'Customer retrieved successfully',
            data: customer
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update customer profile
router.put('/:id', auth_1.authenticateToken, [
    (0, express_validator_1.body)('first_name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('last_name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('phone').optional().isString(),
    (0, express_validator_1.body)('address').optional().isString(),
    (0, express_validator_1.body)('city').optional().isString(),
    (0, express_validator_1.body)('postal_code').optional().isString(),
    (0, express_validator_1.body)('date_of_birth').optional().isISO8601()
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
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        // Check if user can update this customer data
        if (userRole !== 'admin') {
            const [customerCheck] = await pool.execute('SELECT user_id FROM customers WHERE id = ?', [id]);
            if (customerCheck.length === 0 || customerCheck[0].user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }
        const updateData = req.body;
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
        const [result] = await pool.execute(`UPDATE customers SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        const response = {
            success: true,
            message: 'Customer updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get customer orders
router.get('/:id/orders', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        // Check if user can access this customer's orders
        if (userRole !== 'admin') {
            const [customerCheck] = await pool.execute('SELECT user_id FROM customers WHERE id = ?', [id]);
            if (customerCheck.length === 0 || customerCheck[0].user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }
        const [orders] = await pool.execute(`SELECT o.*, 
       COUNT(oi.id) as item_count,
       SUM(oi.total_price) as calculated_total
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.customer_id = ?
       GROUP BY o.id
       ORDER BY o.created_at DESC`, [id]);
        const response = {
            success: true,
            message: 'Customer orders retrieved successfully',
            data: orders
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get customer orders error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get customer repair appointments
router.get('/:id/repairs', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        // Check if user can access this customer's repairs
        if (userRole !== 'admin') {
            const [customerCheck] = await pool.execute('SELECT user_id FROM customers WHERE id = ?', [id]);
            if (customerCheck.length === 0 || customerCheck[0].user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }
        const [repairs] = await pool.execute(`SELECT ra.*, e.first_name as technician_first_name, e.last_name as technician_last_name
       FROM repair_appointments ra
       LEFT JOIN employees e ON ra.technician_id = e.id
       WHERE ra.customer_id = ?
       ORDER BY ra.appointment_date DESC, ra.appointment_time DESC`, [id]);
        const response = {
            success: true,
            message: 'Customer repairs retrieved successfully',
            data: repairs
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get customer repairs error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new customer (Admin only or public registration)
router.post('/', [
    (0, express_validator_1.body)('Name').notEmpty().trim(),
    (0, express_validator_1.body)('UserName').optional().isString(),
    (0, express_validator_1.body)('Password').optional().isLength({ min: 6 }),
    (0, express_validator_1.body)('email').optional().isEmail(),
    (0, express_validator_1.body)('Contact_number').optional().isString(),
    (0, express_validator_1.body)('Address').optional().isString(),
    (0, express_validator_1.body)('NIC').optional().isString()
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
        const { Name, UserName, Password, email, Contact_number, Address, NIC } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if email already exists
        if (email) {
            const [existingEmails] = await pool.execute('SELECT customer_Id FROM customer WHERE email = ?', [email]);
            if (existingEmails.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
        }
        // Check if NIC already exists
        if (NIC) {
            const [existingNIC] = await pool.execute('SELECT customer_Id FROM customer WHERE NIC = ?', [NIC]);
            if (existingNIC.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'NIC already exists'
                });
            }
        }
        // Check if username already exists
        if (UserName) {
            const [existingUsernames] = await pool.execute('SELECT customer_Id FROM customer WHERE UserName = ?', [UserName]);
            if (existingUsernames.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Username already exists'
                });
            }
        }
        // Hash password if provided
        let hashedPassword = null;
        if (Password) {
            const bcrypt = require('bcryptjs');
            hashedPassword = await bcrypt.hash(Password, 10);
        }
        // Normalize optional fields to avoid passing undefined to MySQL
        const normalizedEmail = email ?? null;
        const normalizedContact = Contact_number ?? null;
        const normalizedAddress = Address ?? null;
        const normalizedNIC = NIC ?? null;
        const normalizedUsername = (UserName && String(UserName).trim() !== '')
            ? UserName
            : (normalizedEmail ? String(normalizedEmail).split('@')[0] : null);
        const [result] = await pool.execute(`INSERT INTO customer (Name, UserName, Password, email, Contact_number, Address, NIC) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`, [Name, normalizedUsername, hashedPassword, normalizedEmail, normalizedContact, normalizedAddress, normalizedNIC]);
        const customerId = result.insertId;
        const response = {
            success: true,
            message: 'Customer created successfully',
            data: { customer_Id: customerId }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete customer (Admin only)
router.delete('/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        // Check if customer exists
        const [existingCustomers] = await pool.execute('SELECT customer_Id FROM customer WHERE customer_Id = ?', [id]);
        if (existingCustomers.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        // Check if customer has orders
        const [orders] = await pool.execute('SELECT COUNT(*) as count FROM `order` WHERE custome_id = ?', [id]);
        if (orders[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete customer with existing orders. Consider archiving instead.'
            });
        }
        // Check if customer has repair orders
        const [repairOrders] = await pool.execute('SELECT COUNT(*) as count FROM repair_order WHERE Customer_ID = ?', [id]);
        if (repairOrders[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete customer with existing repair orders. Consider archiving instead.'
            });
        }
        const [result] = await pool.execute('DELETE FROM customer WHERE customer_Id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        const response = {
            success: true,
            message: 'Customer deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete customer error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=customers.js.map