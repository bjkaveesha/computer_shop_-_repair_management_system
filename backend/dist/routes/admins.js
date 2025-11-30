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
// Get all admins (Admin only)
router.get('/', auth_1.authenticateToken, auth_1.requireAdmin, [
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
        const { page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        const [admins] = await pool.execute(`SELECT * FROM admin 
       ORDER BY Created_At DESC 
       LIMIT ? OFFSET ?`, [Number(limit), offset]);
        // Format currency fields if any
        const formattedAdmins = admins.map(admin => ({
            ...admin,
            // Add currency formatting for any numeric fields if needed
        }));
        // Get total count
        const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM admin');
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Admins retrieved successfully',
            data: {
                admins: formattedAdmins,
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
        console.error('Get admins error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single admin
router.get('/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [admins] = await pool.execute('SELECT * FROM admin WHERE Admin_ID = ?', [id]);
        const admin = admins[0];
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        // Don't send password in response
        const { Password, ...adminData } = admin;
        const response = {
            success: true,
            message: 'Admin retrieved successfully',
            data: adminData
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new admin (Admin only)
router.post('/', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Admin_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Username').notEmpty().trim(),
    (0, express_validator_1.body)('Password').isLength({ min: 6 }),
    (0, express_validator_1.body)('Email').optional().isEmail(),
    (0, express_validator_1.body)('Phone').optional().isString(),
    (0, express_validator_1.body)('Address').optional().isString()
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
        const { Admin_Name, Username, Password, Email, Phone, Address } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if username already exists
        const [existingAdmins] = await pool.execute('SELECT Admin_ID FROM admin WHERE Username = ?', [Username]);
        if (existingAdmins.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Username already exists'
            });
        }
        // Check if email already exists (if provided)
        if (Email) {
            const [existingEmails] = await pool.execute('SELECT Admin_ID FROM admin WHERE Email = ?', [Email]);
            if (existingEmails.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
        }
        // Hash password (you should use bcrypt in production)
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(Password, 10);
        const [result] = await pool.execute(`INSERT INTO admin (Admin_Name, Username, Password, Email, Phone, Address) 
       VALUES (?, ?, ?, ?, ?, ?)`, [Admin_Name, Username, hashedPassword, Email, Phone, Address]);
        const adminId = result.insertId;
        const response = {
            success: true,
            message: 'Admin created successfully',
            data: { Admin_ID: adminId }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update admin (Admin only)
router.put('/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Admin_Name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Username').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Password').optional().isLength({ min: 6 }),
    (0, express_validator_1.body)('Email').optional().isEmail(),
    (0, express_validator_1.body)('Phone').optional().isString(),
    (0, express_validator_1.body)('Address').optional().isString()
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
        const updateData = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if admin exists
        const [existingAdmins] = await pool.execute('SELECT Admin_ID FROM admin WHERE Admin_ID = ?', [id]);
        if (existingAdmins.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        // Check if username is being changed and already exists
        if (updateData.Username) {
            const [usernameCheck] = await pool.execute('SELECT Admin_ID FROM admin WHERE Username = ? AND Admin_ID != ?', [updateData.Username, id]);
            if (usernameCheck.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Username already exists'
                });
            }
        }
        // Check if email is being changed and already exists
        if (updateData.Email) {
            const [emailCheck] = await pool.execute('SELECT Admin_ID FROM admin WHERE Email = ? AND Admin_ID != ?', [updateData.Email, id]);
            if (emailCheck.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
        }
        // Hash password if provided
        if (updateData.Password) {
            const bcrypt = require('bcryptjs');
            updateData.Password = await bcrypt.hash(updateData.Password, 10);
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
        await pool.execute(`UPDATE admin SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Admin_ID = ?`, values);
        const response = {
            success: true,
            message: 'Admin updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete admin (Admin only)
router.delete('/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        // Check if admin exists
        const [existingAdmins] = await pool.execute('SELECT Admin_ID FROM admin WHERE Admin_ID = ?', [id]);
        if (existingAdmins.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        // Prevent deleting own account
        if (req.user?.id === Number(id)) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete your own account'
            });
        }
        const [result] = await pool.execute('DELETE FROM admin WHERE Admin_ID = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }
        const response = {
            success: true,
            message: 'Admin deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=admins.js.map