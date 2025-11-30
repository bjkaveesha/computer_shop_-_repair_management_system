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
// Get all repair appointments
router.get('/', auth_1.authenticateToken, auth_1.requireAdminOrTechnician, async (req, res) => {
    try {
        const { status, technician_id, date } = req.query;
        const pool = (0, database_1.getConnection)();
        let query = `
      SELECT ra.*, c.first_name, c.last_name, c.phone, u.email,
             e.first_name as technician_first_name, e.last_name as technician_last_name
      FROM repair_appointments ra
      JOIN customers c ON ra.customer_id = c.id
      JOIN users u ON c.user_id = u.id
      LEFT JOIN employees e ON ra.technician_id = e.id
      WHERE 1=1
    `;
        const params = [];
        if (status) {
            query += ' AND ra.status = ?';
            params.push(status);
        }
        if (technician_id) {
            query += ' AND ra.technician_id = ?';
            params.push(technician_id);
        }
        if (date) {
            query += ' AND ra.appointment_date = ?';
            params.push(date);
        }
        query += ' ORDER BY ra.appointment_date DESC, ra.appointment_time DESC';
        const [repairs] = await pool.execute(query, params);
        const response = {
            success: true,
            message: 'Repair appointments retrieved successfully',
            data: repairs
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get repairs error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single repair appointment
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        const [repairs] = await pool.execute(`SELECT ra.*, c.first_name, c.last_name, c.phone, c.address, u.email,
              e.first_name as technician_first_name, e.last_name as technician_last_name,
              e.phone as technician_phone
       FROM repair_appointments ra
       JOIN customers c ON ra.customer_id = c.id
       JOIN users u ON c.user_id = u.id
       LEFT JOIN employees e ON ra.technician_id = e.id
       WHERE ra.id = ?`, [id]);
        const repair = repairs[0];
        if (!repair) {
            return res.status(404).json({
                success: false,
                message: 'Repair appointment not found'
            });
        }
        // Check if user can access this repair
        if (userRole === 'customer') {
            const [customerCheck] = await pool.execute('SELECT user_id FROM customers WHERE id = ?', [repair.customer_id]);
            if (customerCheck.length === 0 || customerCheck[0].user_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }
        // Get repair items
        const [repairItems] = await pool.execute(`SELECT ri.*, p.name as product_name, p.sku, p.image_url
       FROM repair_items ri
       JOIN products p ON ri.product_id = p.id
       WHERE ri.repair_id = ?`, [id]);
        const response = {
            success: true,
            message: 'Repair appointment retrieved successfully',
            data: {
                ...repair,
                items: repairItems
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get repair error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new repair appointment
router.post('/', auth_1.authenticateToken, [
    (0, express_validator_1.body)('appointment_date').isISO8601(),
    (0, express_validator_1.body)('appointment_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
    (0, express_validator_1.body)('device_type').optional().isString(),
    (0, express_validator_1.body)('device_model').optional().isString(),
    (0, express_validator_1.body)('issue_description').optional().isString(),
    (0, express_validator_1.body)('estimated_cost').optional().isFloat({ min: 0 })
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
        const { appointment_date, appointment_time, device_type, device_model, issue_description, estimated_cost } = req.body;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Get customer ID
        const [customers] = await pool.execute('SELECT id FROM customers WHERE user_id = ?', [userId]);
        const customer = customers[0];
        if (!customer) {
            return res.status(404).json({
                success: false,
                message: 'Customer profile not found'
            });
        }
        const customerId = customer.id;
        // Generate appointment number
        const appointmentNumber = `REP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const [result] = await pool.execute(`INSERT INTO repair_appointments (appointment_number, customer_id, appointment_date, 
       appointment_time, device_type, device_model, issue_description, estimated_cost) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [appointmentNumber, customerId, appointment_date, appointment_time,
            device_type, device_model, issue_description, estimated_cost]);
        const repairId = result.insertId;
        const response = {
            success: true,
            message: 'Repair appointment created successfully',
            data: { repair_id: repairId, appointment_number: appointmentNumber }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create repair error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Assign technician to repair (Admin only)
router.put('/:id/assign', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('technician_id').isInt()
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
        const { technician_id } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if technician exists and is active
        const [technicians] = await pool.execute('SELECT id FROM employees WHERE id = ? AND is_active = 1', [technician_id]);
        if (technicians.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Technician not found or inactive'
            });
        }
        const [result] = await pool.execute('UPDATE repair_appointments SET technician_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [technician_id, id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair appointment not found'
            });
        }
        const response = {
            success: true,
            message: 'Technician assigned successfully'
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
// Update repair status
router.put('/:id/status', auth_1.authenticateToken, auth_1.requireAdminOrTechnician, [
    (0, express_validator_1.body)('status').isIn(['scheduled', 'in_progress', 'completed', 'cancelled']),
    (0, express_validator_1.body)('actual_cost').optional().isFloat({ min: 0 }),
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
        const { id } = req.params;
        const { status, actual_cost, notes } = req.body;
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        // Check if user can update this repair
        if (userRole === 'technician') {
            const [repairCheck] = await pool.execute('SELECT technician_id FROM repair_appointments WHERE id = ?', [id]);
            const repair = repairCheck[0];
            if (!repair || repair.technician_id !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }
        const updateFields = ['status = ?'];
        const values = [status];
        if (actual_cost !== undefined) {
            updateFields.push('actual_cost = ?');
            values.push(actual_cost);
        }
        if (notes) {
            updateFields.push('notes = ?');
            values.push(notes);
        }
        values.push(id);
        const [result] = await pool.execute(`UPDATE repair_appointments SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair appointment not found'
            });
        }
        const response = {
            success: true,
            message: 'Repair status updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update repair status error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Add repair items (parts used)
router.post('/:id/items', auth_1.authenticateToken, auth_1.requireAdminOrTechnician, [
    (0, express_validator_1.body)('items').isArray({ min: 1 }),
    (0, express_validator_1.body)('items.*.product_id').isInt(),
    (0, express_validator_1.body)('items.*.quantity').isInt({ min: 1 })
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
        const { items } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if repair exists
        const [repairs] = await pool.execute('SELECT id FROM repair_appointments WHERE id = ?', [id]);
        if (repairs.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Repair appointment not found'
            });
        }
        // Start transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            for (const item of items) {
                // Get product details
                const [products] = await connection.execute('SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND is_active = 1', [item.product_id]);
                const product = products[0];
                if (!product) {
                    throw new Error(`Product with ID ${item.product_id} not found`);
                }
                if (product.stock_quantity < item.quantity) {
                    throw new Error(`Insufficient stock for product ${product.name}`);
                }
                const totalPrice = product.price * item.quantity;
                // Add repair item
                await connection.execute('INSERT INTO repair_items (repair_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)', [id, item.product_id, item.quantity, product.price, totalPrice]);
                // Update product stock
                await connection.execute('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?', [item.quantity, item.product_id]);
                // Record inventory transaction
                await connection.execute(`INSERT INTO inventory_transactions (product_id, transaction_type, quantity, 
           reference_type, reference_id, notes) 
           VALUES (?, 'out', ?, 'repair', ?, ?)`, [item.product_id, item.quantity, id, `Repair ${id} - ${product.name}`]);
            }
            await connection.commit();
            const response = {
                success: true,
                message: 'Repair items added successfully'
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
        console.error('Add repair items error:', error);
        res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : 'Internal server error'
        });
    }
});
// Get today's repairs for technician
router.get('/technician/today', auth_1.authenticateToken, auth_1.requireTechnician, async (req, res) => {
    try {
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Get technician ID
        const [employees] = await pool.execute('SELECT id FROM employees WHERE user_id = ?', [userId]);
        const employee = employees[0];
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Technician profile not found'
            });
        }
        const technicianId = employee.id;
        const today = new Date().toISOString().split('T')[0];
        const [repairs] = await pool.execute(`SELECT ra.*, c.first_name, c.last_name, c.phone, u.email
       FROM repair_appointments ra
       JOIN customers c ON ra.customer_id = c.id
       JOIN users u ON c.user_id = u.id
       WHERE ra.technician_id = ? AND ra.appointment_date = ?
       ORDER BY ra.appointment_time ASC`, [technicianId, today]);
        const response = {
            success: true,
            message: 'Today\'s repairs retrieved successfully',
            data: repairs
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get today\'s repairs error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=repairs.js.map