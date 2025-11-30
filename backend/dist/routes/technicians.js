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
// Get all technicians
router.get('/', auth_1.authenticateToken, [
    (0, express_validator_1.query)('page').optional().isInt({ min: 1 }),
    (0, express_validator_1.query)('limit').optional().isInt({ min: 1, max: 100 }),
    (0, express_validator_1.query)('active_only').optional().isBoolean().toBoolean()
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
        const { page = 1, limit = 10, active_only = 'true' } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        let whereClause = '';
        if (active_only === 'true') {
            whereClause = 'WHERE Is_Active = 1';
        }
        const [technicians] = await pool.execute(`SELECT Technician_Id, Technician_Name, Contact_Number, NIC, Address, 
              Email_Address, Job_Role, Hire_Date, Salary, Is_Active, Created_At, Updated_At
       FROM technician 
       ${whereClause}
       ORDER BY Created_At DESC 
       LIMIT ? OFFSET ?`, [Number(limit), offset]);
        // Format salary as currency
        const formattedTechnicians = technicians.map(tech => ({
            ...tech,
            Salary_Formatted: tech.Salary ? (0, currency_1.formatCurrency)(tech.Salary) : null
        }));
        // Get total count
        let countQuery = 'SELECT COUNT(*) as total FROM technician';
        if (active_only === 'true') {
            countQuery += ' WHERE Is_Active = 1';
        }
        const [countResult] = await pool.execute(countQuery);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Technicians retrieved successfully',
            data: {
                technicians: formattedTechnicians,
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
        console.error('Get technicians error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get single technician
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [technicians] = await pool.execute(`SELECT Technician_Id, Technician_Name, Contact_Number, NIC, Address, 
              Email_Address, Job_Role, Hire_Date, Salary, Is_Active, Created_At, Updated_At,
              (SELECT COUNT(*) FROM repair_order WHERE Technician_id = ? AND Repair_Status != 'cancelled') as Total_Repairs,
              (SELECT COUNT(*) FROM repair_order WHERE Technician_id = ? AND Repair_Status = 'completed') as Completed_Repairs
       FROM technician 
       WHERE Technician_Id = ?`, [id, id, id]);
        const technician = technicians[0];
        if (!technician) {
            return res.status(404).json({
                success: false,
                message: 'Technician not found'
            });
        }
        // Format salary as currency
        const formattedTechnician = {
            ...technician,
            Salary_Formatted: technician.Salary ? (0, currency_1.formatCurrency)(technician.Salary) : null
        };
        const response = {
            success: true,
            message: 'Technician retrieved successfully',
            data: formattedTechnician
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get technician error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new technician (Admin only)
router.post('/', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Technician_Name').trim().notEmpty(),
    (0, express_validator_1.body)('Contact_Number').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('NIC').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Address').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Email_Address').optional({ checkFalsy: true, nullable: true }).isEmail().normalizeEmail(),
    (0, express_validator_1.body)('Job_Role').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Username').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Password').optional({ checkFalsy: true, nullable: true }).isLength({ min: 6 }),
    (0, express_validator_1.body)('Hire_Date').optional({ checkFalsy: true, nullable: true }).isISO8601(),
    (0, express_validator_1.body)('Salary').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 })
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
        const { Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, Username, Password, Hire_Date, Salary } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if NIC already exists
        if (NIC) {
            const [existingNIC] = await pool.execute('SELECT Technician_Id FROM technician WHERE NIC = ?', [NIC]);
            if (existingNIC.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'NIC already exists'
                });
            }
        }
        // Check if email already exists
        if (Email_Address) {
            const [existingEmail] = await pool.execute('SELECT Technician_Id FROM technician WHERE Email_Address = ?', [Email_Address]);
            if (existingEmail.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
        }
        // Check if username already exists
        if (Username) {
            const [existingUsername] = await pool.execute('SELECT Technician_Id FROM technician WHERE Username = ?', [Username]);
            if (existingUsername.length > 0) {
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
        const [result] = await pool.execute(`INSERT INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, 
                              Job_Role, Username, Password, Hire_Date, Salary, Is_Active) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`, [Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role,
            Username, hashedPassword, Hire_Date, Salary]);
        const technicianId = result.insertId;
        const response = {
            success: true,
            message: 'Technician created successfully',
            data: { Technician_Id: technicianId }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create technician error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update technician (Admin only)
router.put('/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Technician_Name').optional({ checkFalsy: true }).notEmpty().trim(),
    (0, express_validator_1.body)('Contact_Number').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('NIC').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Address').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Email_Address').optional({ checkFalsy: true, nullable: true }).isEmail().normalizeEmail(),
    (0, express_validator_1.body)('Job_Role').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Username').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Password').optional({ checkFalsy: true, nullable: true }).isLength({ min: 6 }),
    (0, express_validator_1.body)('Hire_Date').optional({ checkFalsy: true, nullable: true }).isISO8601(),
    (0, express_validator_1.body)('Salary').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 }),
    (0, express_validator_1.body)('Is_Active').optional({ checkFalsy: true, nullable: true }).isBoolean()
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
        // Check if technician exists
        const [existingTechnicians] = await pool.execute('SELECT Technician_Id FROM technician WHERE Technician_Id = ?', [id]);
        if (existingTechnicians.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Technician not found'
            });
        }
        // Check if NIC is being changed and already exists
        if (updateData.NIC) {
            const [nicCheck] = await pool.execute('SELECT Technician_Id FROM technician WHERE NIC = ? AND Technician_Id != ?', [updateData.NIC, id]);
            if (nicCheck.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'NIC already exists'
                });
            }
        }
        // Check if email is being changed and already exists
        if (updateData.Email_Address) {
            const [emailCheck] = await pool.execute('SELECT Technician_Id FROM technician WHERE Email_Address = ? AND Technician_Id != ?', [updateData.Email_Address, id]);
            if (emailCheck.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
        }
        // Check if username is being changed and already exists
        if (updateData.Username) {
            const [usernameCheck] = await pool.execute('SELECT Technician_Id FROM technician WHERE Username = ? AND Technician_Id != ?', [updateData.Username, id]);
            if (usernameCheck.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Username already exists'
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
        await pool.execute(`UPDATE technician SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Technician_Id = ?`, values);
        const response = {
            success: true,
            message: 'Technician updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update technician error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete technician (Admin only - soft delete)
router.delete('/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        // Check if technician exists
        const [existingTechnicians] = await pool.execute('SELECT Technician_Id FROM technician WHERE Technician_Id = ?', [id]);
        if (existingTechnicians.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Technician not found'
            });
        }
        // Check if technician has active repair orders
        const [repairOrders] = await pool.execute(`SELECT COUNT(*) as count FROM repair_order 
       WHERE Technician_id = ? AND Repair_Status NOT IN ('completed', 'cancelled')`, [id]);
        if (repairOrders[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete technician with active repair orders'
            });
        }
        // Hard delete technician (safe because Repair_Order has FK ON DELETE SET NULL)
        const [result] = await pool.execute('DELETE FROM technician WHERE Technician_Id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Technician not found'
            });
        }
        const response = {
            success: true,
            message: 'Technician deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete technician error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=technicians.js.map