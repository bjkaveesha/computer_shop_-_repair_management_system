import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { getConnection } from '../utils/database';
import { authenticateToken } from '../middleware/auth';
import { LoginRequest, RegisterRequest, AuthResponse, ApiResponse } from '../types';

const router = express.Router();

// Register new user
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['customer', 'admin', 'technician']),
  body('first_name').notEmpty().trim(),
  body('last_name').notEmpty().trim()
], async (req: express.Request, res: express.Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password, role, first_name, last_name, phone, address }: RegisterRequest = req.body;
    const pool = getConnection();
    const hashedPassword = await bcrypt.hash(password, 10);
    const name = `${first_name} ${last_name}`;
    const username = email.split('@')[0]; // Generate a simple username from email

    let userId: number = 0;

    if (role === 'customer') {
      // Check if customer exists
      const [existing] = await pool.execute(
        'SELECT customer_Id FROM customer WHERE email = ? OR UserName = ?',
        [email, username]
      );

      if ((existing as any[]).length > 0) {
        return res.status(400).json({ success: false, message: 'Customer with this email or username already exists' });
      }

      // Create customer
      const [result] = await pool.execute(
        'INSERT INTO customer (Name, email, Password, Contact_number, Address, UserName) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, hashedPassword, phone, address, username]
      );
      userId = (result as any).insertId;

    } else if (role === 'technician') {
      // Check if technician exists
      const [existing] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Email_Address = ? OR Username = ?',
        [email, username]
      );

      if ((existing as any[]).length > 0) {
        return res.status(400).json({ success: false, message: 'Technician with this email or username already exists' });
      }

      // Create technician
      const [result] = await pool.execute(
        'INSERT INTO technician (Technician_Name, Email_Address, Password, Contact_Number, Address, Username, Job_Role) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name, email, hashedPassword, phone, address, username, 'Technician']
      );
      userId = (result as any).insertId;

    } else if (role === 'admin') {
      // Check if admin exists
      const [existing] = await pool.execute(
        'SELECT Admin_ID FROM admin WHERE Email = ? OR Username = ?',
        [email, username]
      );

      if ((existing as any[]).length > 0) {
        return res.status(400).json({ success: false, message: 'Admin with this email or username already exists' });
      }

      // Create admin
      const [result] = await pool.execute(
        'INSERT INTO admin (Admin_Name, Email, Password, Phone, Address, Username) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, hashedPassword, phone, address, username]
      );
      userId = (result as any).insertId;
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: userId, email, role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' } as jwt.SignOptions
    );

    const response: ApiResponse<AuthResponse> = {
      success: true,
      message: 'User registered successfully',
      data: {
        token,
        user: { id: userId, email, role }
      }
    };

    res.status(201).json(response);
  } catch (error) {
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
  body('email').isString().trim().notEmpty(),
  body('password').notEmpty()
], async (req: express.Request, res: express.Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    // Treat incoming "email" as a generic identifier (email or username)
    const { email: identifier, password }: LoginRequest = req.body as any;
    console.log(`Login attempt for identifier: ${identifier}`);
    const pool = getConnection();

    let user: any = null;
    let role = '';
    let userId: number = 0;

    // Check admin table first (ERD schema)
    try {
      const [admins] = await pool.execute(
        'SELECT Admin_ID, Email, Password, Admin_Name, Username FROM admin WHERE Email = ? OR Username = ?',
        [identifier, identifier]
      );

      if ((admins as any[]).length > 0) {
        user = (admins as any[])[0];
        role = 'admin';
        userId = user.Admin_ID;
        console.log('User found in admin table');
      }
    } catch (err) {
      console.error('Error checking admin table:', err);
    }

    // Check technician table if not found in admin
    if (!user) {
      try {
        const [technicians] = await pool.execute(
          // Match existing ERD technician schema; allow login via email or username
          'SELECT Technician_Id AS Technician_ID, Email_Address, Password, Technician_Name, Username FROM technician WHERE Email_Address = ? OR Username = ?',
          [identifier, identifier]
        );

        if ((technicians as any[]).length > 0) {
          user = (technicians as any[])[0];
          role = 'technician';
          userId = user.Technician_ID;
          user.Email = user.Email_Address || user.Email; // Normalize field name
          console.log('User found in technician table');
        }
      } catch (err) {
        console.error('Error checking technician table:', err);
      }
    }

    // Check customer table if not found in admin or technician
    if (!user) {
      try {
        const [customers] = await pool.execute(
          'SELECT customer_Id, email, Password, Name, UserName FROM customer WHERE email = ? OR UserName = ?',
          [identifier, identifier]
        );

        if ((customers as any[]).length > 0) {
          user = (customers as any[])[0];
          role = 'customer';
          userId = user.customer_Id;
          console.log('User found in customer table');
        }
      } catch (err) {
        console.error('Error checking customer table:', err);
      }
    }

    if (!user || userId === 0) {
      console.log('User not found in any table');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Verify password (field name varies by table: Password for admin/technician/customer)
    const passwordHash = user.Password || user.password;
    if (!passwordHash) {
      console.log('Password hash missing for user');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isValidPassword = await bcrypt.compare(password, passwordHash);
    if (!isValidPassword) {
      console.log('Password verification failed');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate JWT token
    const userEmail = user.Email || user.Email_Address || user.email || user.Username;
    const token = jwt.sign(
      { id: userId, email: userEmail, role: role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' } as jwt.SignOptions
    );

    const response: ApiResponse<AuthResponse> = {
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: { id: userId, email: userEmail, role: role }
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
});

// Get current user profile (works with ERD schema)
router.get('/profile', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;
    const pool = getConnection();

    let profile: any = null;

    if (role === 'admin') {
      const [admins] = await pool.execute(
        'SELECT Admin_ID, Admin_Name, Username, Email, Phone, Address, Created_At, Updated_At FROM admin WHERE Admin_ID = ?',
        [userId]
      );
      profile = (admins as any[])[0];
      if (profile) {
        profile.id = profile.Admin_ID;
        profile.first_name = profile.Admin_Name?.split(' ')[0] || '';
        profile.last_name = profile.Admin_Name?.split(' ').slice(1).join(' ') || '';
        profile.employee_id = `ADM-${profile.Admin_ID}`;
        profile.position = 'Administrator';
        profile.is_active = true;
      }
    } else if (role === 'technician') {
      const [technicians] = await pool.execute(
        'SELECT Technician_ID, Technician_Name, Email_Address, Contact_Number, NIC, Address, Job_Role, Hire_Date, Salary, Is_Active, Created_At, Updated_At FROM technician WHERE Technician_ID = ?',
        [userId]
      );
      profile = (technicians as any[])[0];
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
    } else if (role === 'customer') {
      const [customers] = await pool.execute(
        'SELECT customer_Id, Name, email, Contact_number, Address, NIC, Created_At, Updated_At FROM customer WHERE customer_Id = ?',
        [userId]
      );
      profile = (customers as any[])[0];
      if (profile) {
        profile.id = profile.customer_Id;
        profile.first_name = profile.Name?.split(' ')[0] || '';
        profile.last_name = profile.Name?.split(' ').slice(1).join(' ') || '';
        profile.phone = profile.Contact_number;
        profile.address = profile.Address;
      }
    }

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: 'Profile retrieved successfully',
      data: profile
    };

    res.json(response);
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
});

// Development login bypass (only in development mode)
router.post('/dev-login', async (req: express.Request, res: express.Response) => {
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
    const token = jwt.sign(
      { id: devUser.id, email: devUser.email, role: devUser.role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' } as jwt.SignOptions
    );

    const response: ApiResponse<AuthResponse> = {
      success: true,
      message: 'Development login successful',
      data: {
        token,
        user: devUser
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Development login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Logout (client-side token removal)
router.post('/logout', authenticateToken, (req: express.Request, res: express.Response) => {
  res.json({
    success: true,
    message: 'Logout successful'
  });
});

// Forgot Password - Send OTP to email
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req: express.Request, res: express.Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Valid email is required',
        errors: errors.array()
      });
    }

    const { email } = req.body;
    const pool = getConnection();

    // Check if customer exists
    const [customers] = await pool.execute(
      'SELECT customer_Id, email FROM customer WHERE email = ?',
      [email]
    );

    if ((customers as any[]).length === 0) {
      // Don't reveal if email exists or not for security
      return res.json({
        success: true,
        message: 'If the email exists, an OTP has been sent'
      });
    }

    // Generate OTP
    const { generateOTP, sendOTPEmail } = require('../utils/emailService');
    const otp = generateOTP();
    const otpHash = await bcrypt.hash(otp, 10);

    // Store OTP in database with 10 minute expiration
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await pool.execute(
      'INSERT INTO password_reset_otps (email, otp_hash, expires_at) VALUES (?, ?, ?)',
      [email, otpHash, expiresAt]
    );

    // Send OTP email
    await sendOTPEmail(email, otp);

    res.json({
      success: true,
      message: 'If the email exists, an OTP has been sent'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Verify OTP
router.post('/verify-otp', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isString().isLength({ min: 6, max: 6 })
], async (req: express.Request, res: express.Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Valid email and 6-digit OTP are required',
        errors: errors.array()
      });
    }

    const { email, otp } = req.body;
    const pool = getConnection();

    // Get the most recent unused OTP for this email
    const [otps] = await pool.execute(
      `SELECT id, otp_hash, expires_at FROM password_reset_otps 
       WHERE email = ? AND used = FALSE 
       ORDER BY created_at DESC LIMIT 1`,
      [email]
    );

    if ((otps as any[]).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    const otpRecord = (otps as any[])[0];

    // Check if OTP is expired
    if (new Date() > new Date(otpRecord.expires_at)) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.'
      });
    }

    // Verify OTP
    const isValidOTP = await bcrypt.compare(otp, otpRecord.otp_hash);
    if (!isValidOTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully'
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Reset Password with OTP
router.post('/reset-password', [
  body('email').isEmail().normalizeEmail(),
  body('otp').isString().isLength({ min: 6, max: 6 }),
  body('newPassword').isLength({ min: 6 })
], async (req: express.Request, res: express.Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, otp, newPassword } = req.body;
    const pool = getConnection();

    // Get the most recent unused OTP for this email
    const [otps] = await pool.execute(
      `SELECT id, otp_hash, expires_at FROM password_reset_otps 
       WHERE email = ? AND used = FALSE 
       ORDER BY created_at DESC LIMIT 1`,
      [email]
    );

    if ((otps as any[]).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    const otpRecord = (otps as any[])[0];

    // Check if OTP is expired
    if (new Date() > new Date(otpRecord.expires_at)) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.'
      });
    }

    // Verify OTP
    const isValidOTP = await bcrypt.compare(otp, otpRecord.otp_hash);
    if (!isValidOTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update customer password
    await pool.execute(
      'UPDATE customer SET Password = ?, Updated_At = CURRENT_TIMESTAMP WHERE email = ?',
      [hashedPassword, email]
    );

    // Mark OTP as used
    await pool.execute(
      'UPDATE password_reset_otps SET used = TRUE WHERE id = ?',
      [otpRecord.id]
    );

    res.json({
      success: true,
      message: 'Password reset successful. You can now log in with your new password.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;
