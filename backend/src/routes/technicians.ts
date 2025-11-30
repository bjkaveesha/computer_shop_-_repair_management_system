import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { getConnection } from '../utils/database';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { ApiResponse } from '../types';
import { formatCurrency } from '../utils/currency';

const router = express.Router();

// Get all technicians
router.get('/', authenticateToken, [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('active_only').optional().isBoolean().toBoolean()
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

    const { page = 1, limit = 10, active_only = 'true' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const pool = getConnection();

    let whereClause = '';
    if (active_only === 'true') {
      whereClause = 'WHERE Is_Active = 1';
    }

    const [technicians] = await pool.execute(
      `SELECT Technician_Id, Technician_Name, Contact_Number, NIC, Address, 
              Email_Address, Job_Role, Hire_Date, Salary, Is_Active, Created_At, Updated_At
       FROM technician 
       ${whereClause}
       ORDER BY Created_At DESC 
       LIMIT ? OFFSET ?`,
      [Number(limit), offset]
    );

    // Format salary as currency
    const formattedTechnicians = (technicians as any[]).map(tech => ({
      ...tech,
      Salary_Formatted: tech.Salary ? formatCurrency(tech.Salary) : null
    }));

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM technician';
    if (active_only === 'true') {
      countQuery += ' WHERE Is_Active = 1';
    }
    const [countResult] = await pool.execute(countQuery);
    const total = (countResult as any[])[0].total;

    const response: ApiResponse = {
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
  } catch (error) {
    console.error('Get technicians error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get single technician
router.get('/:id', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const pool = getConnection();

    const [technicians] = await pool.execute(
      `SELECT Technician_Id, Technician_Name, Contact_Number, NIC, Address, 
              Email_Address, Job_Role, Hire_Date, Salary, Is_Active, Created_At, Updated_At,
              (SELECT COUNT(*) FROM repair_order WHERE Technician_id = ? AND Repair_Status != 'cancelled') as Total_Repairs,
              (SELECT COUNT(*) FROM repair_order WHERE Technician_id = ? AND Repair_Status = 'completed') as Completed_Repairs
       FROM technician 
       WHERE Technician_Id = ?`,
      [id, id, id]
    );

    const technician = (technicians as any[])[0];
    if (!technician) {
      return res.status(404).json({
        success: false,
        message: 'Technician not found'
      });
    }

    // Format salary as currency
    const formattedTechnician = {
      ...technician,
      Salary_Formatted: technician.Salary ? formatCurrency(technician.Salary) : null
    };

    const response: ApiResponse = {
      success: true,
      message: 'Technician retrieved successfully',
      data: formattedTechnician
    };

    res.json(response);
  } catch (error) {
    console.error('Get technician error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new technician (Admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('Technician_Name').trim().notEmpty(),
  body('Contact_Number').optional({ checkFalsy: true, nullable: true }).isString(),
  body('NIC').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Address').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Email_Address').optional({ checkFalsy: true, nullable: true }).isEmail().normalizeEmail(),
  body('Job_Role').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Username').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Password').optional({ checkFalsy: true, nullable: true }).isLength({ min: 6 }),
  body('Hire_Date').optional({ checkFalsy: true, nullable: true }).isISO8601(),
  body('Salary').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 })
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
      Technician_Name, 
      Contact_Number, 
      NIC, 
      Address, 
      Email_Address, 
      Job_Role, 
      Username,
      Password,
      Hire_Date, 
      Salary 
    } = req.body;
    const pool = getConnection();

    // Check if NIC already exists
    if (NIC) {
      const [existingNIC] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE NIC = ?',
        [NIC]
      );

      if ((existingNIC as any[]).length > 0) {
        return res.status(400).json({
          success: false,
          message: 'NIC already exists'
        });
      }
    }

    // Check if email already exists
    if (Email_Address) {
      const [existingEmail] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Email_Address = ?',
        [Email_Address]
      );

      if ((existingEmail as any[]).length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
    }

    // Check if username already exists
    if (Username) {
      const [existingUsername] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Username = ?',
        [Username]
      );

      if ((existingUsername as any[]).length > 0) {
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

    const [result] = await pool.execute(
      `INSERT INTO technician (Technician_Name, Contact_Number, NIC, Address, Email_Address, 
                              Job_Role, Username, Password, Hire_Date, Salary, Is_Active) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [Technician_Name, Contact_Number, NIC, Address, Email_Address, Job_Role, 
       Username, hashedPassword, Hire_Date, Salary]
    );

    const technicianId = (result as any).insertId;

    const response: ApiResponse = {
      success: true,
      message: 'Technician created successfully',
      data: { Technician_Id: technicianId }
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create technician error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update technician (Admin only)
router.put('/:id', authenticateToken, requireAdmin, [
  body('Technician_Name').optional({ checkFalsy: true }).notEmpty().trim(),
  body('Contact_Number').optional({ checkFalsy: true, nullable: true }).isString(),
  body('NIC').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Address').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Email_Address').optional({ checkFalsy: true, nullable: true }).isEmail().normalizeEmail(),
  body('Job_Role').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Username').optional({ checkFalsy: true, nullable: true }).isString(),
  body('Password').optional({ checkFalsy: true, nullable: true }).isLength({ min: 6 }),
  body('Hire_Date').optional({ checkFalsy: true, nullable: true }).isISO8601(),
  body('Salary').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 }),
  body('Is_Active').optional({ checkFalsy: true, nullable: true }).isBoolean()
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

    // Check if technician exists
    const [existingTechnicians] = await pool.execute(
      'SELECT Technician_Id FROM technician WHERE Technician_Id = ?',
      [id]
    );

    if ((existingTechnicians as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Technician not found'
      });
    }

    // Check if NIC is being changed and already exists
    if (updateData.NIC) {
      const [nicCheck] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE NIC = ? AND Technician_Id != ?',
        [updateData.NIC, id]
      );

      if ((nicCheck as any[]).length > 0) {
        return res.status(400).json({
          success: false,
          message: 'NIC already exists'
        });
      }
    }

    // Check if email is being changed and already exists
    if (updateData.Email_Address) {
      const [emailCheck] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Email_Address = ? AND Technician_Id != ?',
        [updateData.Email_Address, id]
      );

      if ((emailCheck as any[]).length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
    }

    // Check if username is being changed and already exists
    if (updateData.Username) {
      const [usernameCheck] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Username = ? AND Technician_Id != ?',
        [updateData.Username, id]
      );

      if ((usernameCheck as any[]).length > 0) {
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

    await pool.execute(
      `UPDATE technician SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Technician_Id = ?`,
      values
    );

    const response: ApiResponse = {
      success: true,
      message: 'Technician updated successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Update technician error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete technician (Admin only - soft delete)
router.delete('/:id', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const pool = getConnection();

    // Check if technician exists
    const [existingTechnicians] = await pool.execute(
      'SELECT Technician_Id FROM technician WHERE Technician_Id = ?',
      [id]
    );

    if ((existingTechnicians as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Technician not found'
      });
    }

    // Check if technician has active repair orders
    const [repairOrders] = await pool.execute(
      `SELECT COUNT(*) as count FROM repair_order 
       WHERE Technician_id = ? AND Repair_Status NOT IN ('completed', 'cancelled')`,
      [id]
    );

    if ((repairOrders as any[])[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete technician with active repair orders'
      });
    }

    // Hard delete technician (safe because Repair_Order has FK ON DELETE SET NULL)
    const [result] = await pool.execute(
      'DELETE FROM technician WHERE Technician_Id = ?',
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Technician not found'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: 'Technician deleted successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Delete technician error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;

