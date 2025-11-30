"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const express_validator_1 = require("express-validator");
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Register new user
router.post('/register', [
    (0, express_validator_1.body)('email').isEmail().normalizeEmail(),
    (0, express_validator_1.body)('password').isLength({ min: 6 }),
    (0, express_validator_1.body)('role').isIn(['customer', 'admin', 'technician']),
    (0, express_validator_1.body)('first_name').notEmpty().trim(),
    (0, express_validator_1.body)('last_name').notEmpty().trim()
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
        const { email, password, role, first_name, last_name, phone, address } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if user already exists
        const [existingUsers] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }
        // Hash password
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        // Create user
        const [userResult] = await pool.execute('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, hashedPassword, role]);
        const userId = userResult.insertId;
        // Create customer or employee record based on role
        if (role === 'customer') {
            await pool.execute('INSERT INTO customers (user_id, first_name, last_name, phone, address) VALUES (?, ?, ?, ?, ?)', [userId, first_name, last_name, phone, address]);
        }
        else if (role === 'technician' || role === 'admin') {
            const employeeId = `EMP${Date.now()}`;
            await pool.execute('INSERT INTO employees (user_id, employee_id, first_name, last_name, phone, address, position) VALUES (?, ?, ?, ?, ?, ?, ?)', [userId, employeeId, first_name, last_name, phone, address, role]);
        }
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ id: userId, email, role }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
        const response = {
            success: true,
            message: 'User registered successfully',
            data: {
                token,
                user: { id: userId, email, role }
            }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Login user (works with ERD schema: admin, technician, customer tables)
router.post('/login', [
    // Accept email OR username in the "email" field (identifier)
    (0, express_validator_1.body)('email').isString().trim().notEmpty(),
    (0, express_validator_1.body)('password').notEmpty()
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
        // Treat incoming "email" as a generic identifier (email or username)
        const { email: identifier, password } = req.body;
        const pool = (0, database_1.getConnection)();
        let user = null;
        let role = '';
        let userId = 0;
        // Check admin table first (ERD schema)
        try {
            const [admins] = await pool.execute('SELECT Admin_ID, Email, Password, Admin_Name, Username FROM admin WHERE Email = ? OR Username = ?', [identifier, identifier]);
            if (admins.length > 0) {
                user = admins[0];
                role = 'admin';
                userId = user.Admin_ID;
            }
        }
        catch (err) {
            console.error('Error checking admin table:', err);
        }
        // Check technician table if not found in admin
        if (!user) {
            try {
                const [technicians] = await pool.execute(
                // Match existing ERD technician schema; allow login via email or username
                'SELECT Technician_Id AS Technician_ID, Email_Address, Password, Technician_Name, Username FROM technician WHERE Email_Address = ? OR Username = ?', [identifier, identifier]);
                if (technicians.length > 0) {
                    user = technicians[0];
                    role = 'technician';
                    userId = user.Technician_ID;
                    user.Email = user.Email_Address || user.Email; // Normalize field name
                }
            }
            catch (err) {
                console.error('Error checking technician table:', err);
            }
        }
        // Check customer table if not found in admin or technician
        if (!user) {
            try {
                const [customers] = await pool.execute('SELECT customer_Id, email, Password, Name, UserName FROM customer WHERE email = ? OR UserName = ?', [identifier, identifier]);
                if (customers.length > 0) {
                    user = customers[0];
                    role = 'customer';
                    userId = user.customer_Id;
                }
            }
            catch (err) {
                console.error('Error checking customer table:', err);
            }
        }
        if (!user || userId === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
        // Verify password (field name varies by table: Password for admin/technician/customer)
        const passwordHash = user.Password || user.password;
        if (!passwordHash) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
        const isValidPassword = await bcryptjs_1.default.compare(password, passwordHash);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
        // Generate JWT token
        const userEmail = user.Email || user.Email_Address || user.email || user.Username;
        const token = jsonwebtoken_1.default.sign({ id: userId, email: userEmail, role: role }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
        const response = {
            success: true,
            message: 'Login successful',
            data: {
                token,
                user: { id: userId, email: userEmail, role: role }
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});
// Get current user profile (works with ERD schema)
router.get('/profile', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        const role = req.user?.role;
        const pool = (0, database_1.getConnection)();
        let profile = null;
        if (role === 'admin') {
            const [admins] = await pool.execute('SELECT Admin_ID, Admin_Name, Username, Email, Phone, Address, Created_At, Updated_At FROM admin WHERE Admin_ID = ?', [userId]);
            profile = admins[0];
            if (profile) {
                profile.id = profile.Admin_ID;
                profile.first_name = profile.Admin_Name?.split(' ')[0] || '';
                profile.last_name = profile.Admin_Name?.split(' ').slice(1).join(' ') || '';
                profile.employee_id = `ADM-${profile.Admin_ID}`;
                profile.position = 'Administrator';
                profile.is_active = true;
            }
        }
        else if (role === 'technician') {
            const [technicians] = await pool.execute('SELECT Technician_ID, Technician_Name, Email_Address, Contact_Number, NIC, Address, Job_Role, Hire_Date, Salary, Is_Active, Created_At, Updated_At FROM technician WHERE Technician_ID = ?', [userId]);
            profile = technicians[0];
            if (profile) {
                profile.id = profile.Technician_ID;
                profile.email = profile.Email_Address;
                profile.first_name = profile.Technician_Name?.split(' ')[0] || '';
                profile.last_name = profile.Technician_Name?.split(' ').slice(1).join(' ') || '';
                profile.phone = profile.Contact_Number;
                profile.employee_id = `TECH-${profile.Technician_ID}`;
                profile.position = profile.Job_Role;
                profile.is_active = profile.Is_Active === 1;
            }
        }
        else if (role === 'customer') {
            const [customers] = await pool.execute('SELECT customer_Id, Name, email, Contact_number, Address, NIC, Created_At, Updated_At FROM customer WHERE customer_Id = ?', [userId]);
            profile = customers[0];
            if (profile) {
                profile.id = profile.customer_Id;
                profile.first_name = profile.Name?.split(' ')[0] || '';
                profile.last_name = profile.Name?.split(' ').slice(1).join(' ') || '';
                profile.phone = profile.Contact_number;
            }
        }
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'Profile not found'
            });
        }
        const response = {
            success: true,
            message: 'Profile retrieved successfully',
            data: profile
        };
        res.json(response);
    }
    catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});
// Development login bypass (only in development mode)
router.post('/dev-login', async (req, res) => {
    try {
        // Only allow in development mode
        if (process.env.NODE_ENV !== 'development' || process.env.DEV_BYPASS_AUTH !== 'true') {
            return res.status(403).json({
                success: false,
                message: 'Development login bypass is only available in development mode'
            });
        }
        const { role } = req.body;
        // Validate role
        if (!role || !['admin', 'technician', 'customer'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Valid role (admin, technician, customer) is required'
            });
        }
        // Create a mock user for development
        const devUser = {
            id: parseInt(Date.now().toString().slice(-6)), // Use last 6 digits of timestamp as numeric ID
            email: `dev_${role}@computershop.com`,
            role: role
        };
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ id: devUser.id, email: devUser.email, role: devUser.role }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
        const response = {
            success: true,
            message: 'Development login successful',
            data: {
                token,
                user: devUser
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Development login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Logout (client-side token removal)
router.post('/logout', auth_1.authenticateToken, (req, res) => {
    res.json({
        success: true,
        message: 'Logout successful'
    });
});
exports.default = router;
//# sourceMappingURL=auth.js.map