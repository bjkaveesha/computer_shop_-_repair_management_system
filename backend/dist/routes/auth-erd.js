"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const express_validator_1 = require("express-validator");
const auth_1 = require("../middleware/auth");
const models_1 = require("../models");
const router = express_1.default.Router();
// Register new customer
router.post('/register', [
    (0, express_validator_1.body)('email').isEmail().normalizeEmail(),
    (0, express_validator_1.body)('password').isLength({ min: 6 }),
    (0, express_validator_1.body)('Name').notEmpty().trim(),
    (0, express_validator_1.body)('Contact_number').optional().isLength({ min: 10 }),
    (0, express_validator_1.body)('NIC').optional().isLength({ min: 10 })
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
        const { email, password, Name, Contact_number, NIC, Address, UserName } = req.body;
        // Check if customer already exists
        const existingCustomer = await models_1.Customer.findOne({
            where: { email }
        });
        if (existingCustomer) {
            return res.status(400).json({
                success: false,
                message: 'Customer with this email already exists'
            });
        }
        // Hash password
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        // Create customer
        const customer = await models_1.Customer.create({
            Name,
            email,
            Password: hashedPassword,
            Contact_number,
            NIC,
            Address,
            UserName: UserName || email
        });
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ id: customer.customer_Id, email, role: 'customer' }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
        const response = {
            success: true,
            message: 'Customer registered successfully',
            data: {
                token,
                user: { id: customer.customer_Id, email, role: 'customer' }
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
// Login user (works for all user types)
router.post('/login', [
    (0, express_validator_1.body)('email').isEmail().normalizeEmail(),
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
        const { email, password } = req.body;
        // Try to find user in all tables
        let user = null;
        let role = '';
        // Check customer
        const customer = await models_1.Customer.findOne({ where: { email } });
        if (customer) {
            user = customer;
            role = 'customer';
        }
        // Check technician
        if (!user) {
            const technician = await models_1.Technician.findOne({ where: { Email_Address: email } });
            if (technician) {
                user = technician;
                role = 'technician';
            }
        }
        // Check admin
        if (!user) {
            const admin = await models_1.Admin.findOne({ where: { Email: email } });
            if (admin) {
                user = admin;
                role = 'admin';
            }
        }
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
        // Verify password
        const isValidPassword = await bcryptjs_1.default.compare(password, user.Password);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
        // Generate JWT token
        const token = jsonwebtoken_1.default.sign({ id: user.customer_Id || user.Technician_Id || user.Admin_ID, email, role }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });
        const response = {
            success: true,
            message: 'Login successful',
            data: {
                token,
                user: {
                    id: user.customer_Id || user.Technician_Id || user.Admin_ID,
                    email,
                    role
                }
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get current user profile
router.get('/profile', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        const role = req.user?.role;
        let profile;
        if (role === 'customer') {
            profile = await models_1.Customer.findByPk(userId);
        }
        else if (role === 'technician') {
            profile = await models_1.Technician.findByPk(userId);
        }
        else if (role === 'admin') {
            profile = await models_1.Admin.findByPk(userId);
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
            message: 'Internal server error'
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
//# sourceMappingURL=auth-erd.js.map