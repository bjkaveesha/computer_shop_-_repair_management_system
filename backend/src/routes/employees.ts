import express from 'express';
import { body, validationResult } from 'express-validator';
import { getConnection } from '../utils/database';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { ApiResponse } from '../types';

const router = express.Router();

// Get all employees (Admin only)
router.get('/', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const pool = getConnection();

    const [employees] = await pool.execute(
      `SELECT e.*, u.email, u.is_active as user_active, u.created_at as user_created
       FROM employees e 
       JOIN users u ON e.user_id = u.id 
       ORDER BY e.created_at DESC`
    );

    const response: ApiResponse = {
      success: true,
      message: 'Employees retrieved successfully',
      data: employees
    };

    res.json(response);
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get single employee
router.get('/:id', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const pool = getConnection();

    // Check if user can access this employee data
    if (userRole !== 'admin') {
      const [employeeCheck] = await pool.execute(
        'SELECT user_id FROM employees WHERE id = ?',
        [id]
      );
      
      if ((employeeCheck as any[]).length === 0 || (employeeCheck as any[])[0].user_id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    const [employees] = await pool.execute(
      `SELECT e.*, u.email, u.is_active as user_active
       FROM employees e 
       JOIN users u ON e.user_id = u.id 
       WHERE e.id = ?`,
      [id]
    );

    const employee = (employees as any[])[0];
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: 'Employee retrieved successfully',
      data: employee
    };

    res.json(response);
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new employee (Admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('first_name').notEmpty().trim(),
  body('last_name').notEmpty().trim(),
  body('position').notEmpty().trim(),
  body('phone').optional().isString(),
  body('address').optional().isString(),
  body('hire_date').optional().isISO8601(),
  body('salary').optional().isFloat({ min: 0 })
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

    const {
      email,
      password,
      first_name,
      last_name,
      position,
      phone,
      address,
      hire_date,
      salary
    } = req.body;

    const pool = getConnection();

    // Check if user already exists
    const [existingUsers] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if ((existingUsers as any[]).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Hash password
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Create user
      const [userResult] = await connection.execute(
        'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
        [email, hashedPassword, 'technician']
      );

      const userId = (userResult as any).insertId;

      // Generate employee ID
      const employeeId = `EMP${Date.now()}`;

      // Create employee record
      const [employeeResult] = await connection.execute(
        `INSERT INTO employees (user_id, employee_id, first_name, last_name, phone, 
         address, position, hire_date, salary) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, employeeId, first_name, last_name, phone, address, position, hire_date, salary]
      );

      const employeeDbId = (employeeResult as any).insertId;

      await connection.commit();

      const response: ApiResponse = {
        success: true,
        message: 'Employee created successfully',
        data: { employee_id: employeeDbId, user_id: userId }
      };

      res.status(201).json(response);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update employee (Admin only)
router.put('/:id', authenticateToken, requireAdmin, [
  body('first_name').optional().notEmpty().trim(),
  body('last_name').optional().notEmpty().trim(),
  body('position').optional().notEmpty().trim(),
  body('phone').optional().isString(),
  body('address').optional().isString(),
  body('hire_date').optional().isISO8601(),
  body('salary').optional().isFloat({ min: 0 }),
  body('is_active').optional().isBoolean()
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

    const { id } = req.params;
    const updateData = req.body;
    const pool = getConnection();

    // Remove undefined values
    const filteredData = Object.fromEntries(
      Object.entries(updateData).filter(([_, value]) => value !== undefined)
    );

    if (Object.keys(filteredData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    const setClause = Object.keys(filteredData).map(key => `${key} = ?`).join(', ');
    const values = Object.values(filteredData);
    values.push(id);

    const [result] = await pool.execute(
      `UPDATE employees SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: 'Employee updated successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Deactivate employee (Admin only)
router.put('/:id/deactivate', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const pool = getConnection();

    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Deactivate employee
      const [employeeResult] = await connection.execute(
        'UPDATE employees SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [id]
      );

      if ((employeeResult as any).affectedRows === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Employee not found'
        });
      }

      // Deactivate user account
      const [userResult] = await connection.execute(
        'UPDATE users SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = (SELECT user_id FROM employees WHERE id = ?)',
        [id]
      );

      await connection.commit();

      const response: ApiResponse = {
        success: true,
        message: 'Employee deactivated successfully'
      };

      res.json(response);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Deactivate employee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get employee performance/reports
router.get('/:id/performance', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const pool = getConnection();

    // Get repair statistics
    const [repairStats] = await pool.execute(
      `SELECT 
         COUNT(*) as total_repairs,
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_repairs,
         COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_repairs,
         AVG(CASE WHEN status = 'completed' THEN actual_cost END) as avg_repair_cost,
         SUM(CASE WHEN status = 'completed' THEN actual_cost END) as total_revenue
       FROM repair_appointments 
       WHERE technician_id = ?`,
      [id]
    );

    // Get recent repairs
    const [recentRepairs] = await pool.execute(
      `SELECT ra.*, c.first_name, c.last_name
       FROM repair_appointments ra
       JOIN customers c ON ra.customer_id = c.id
       WHERE ra.technician_id = ?
       ORDER BY ra.created_at DESC
       LIMIT 10`,
      [id]
    );

    const response: ApiResponse = {
      success: true,
      message: 'Employee performance retrieved successfully',
      data: {
        statistics: (repairStats as any[])[0],
        recent_repairs: recentRepairs
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Get employee performance error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;









