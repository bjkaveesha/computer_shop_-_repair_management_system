import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { getConnection } from '../utils/database';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { ApiResponse } from '../types';
import { formatCurrency } from '../utils/currency';

const router = express.Router();

// Create new repair order
router.post('/', authenticateToken, [
  body('Customer_ID').isInt(),
  body('Device_Name').isString(),
  body('Device_Serial_No').optional().isString(),
  body('Repair_Description').optional().isString(),
  body('Estimated_Cost').optional().isFloat({ min: 0 }),
  body('Technician_id').optional().isInt(),
  body('Warranty_Period').optional().isInt({ min: 0 })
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
      Customer_ID,
      Device_Name,
      Device_Serial_No,
      Repair_Description,
      Estimated_Cost,
      Technician_id,
      Warranty_Period
    } = req.body;

    const pool = getConnection();

    // Verify customer exists
    const [customers] = await pool.execute(
      'SELECT customer_Id FROM customer WHERE customer_Id = ?',
      [Customer_ID]
    );

    if ((customers as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Verify technician if provided
    if (Technician_id) {
      const [technicians] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Technician_Id = ? AND Is_Active = 1',
        [Technician_id]
      );

      if ((technicians as any[]).length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Technician not found or inactive'
        });
      }
    }

    const [result] = await pool.execute(
      `INSERT INTO repair_order (
        Customer_ID, Technician_id, Device_Name, Device_Serial_No, 
        Repair_Description, Estimated_Cost, Warranty_Period, Repair_Status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        Customer_ID,
        Technician_id || null,
        Device_Name,
        Device_Serial_No || null,
        Repair_Description || null,
        Estimated_Cost || null,
        Warranty_Period || null
      ]
    );

    const repairId = (result as any).insertId;

    const response: ApiResponse = {
      success: true,
      message: 'Repair order created successfully',
      data: { Repair_Order_ID: repairId }
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create repair order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get all repair orders
router.get('/', authenticateToken, [
  query('status').optional().isString(),
  query('customer_id').optional().isInt(),
  query('technician_id').optional().isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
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

    const { status, customer_id, technician_id, page = 1, limit = 10 } = req.query;
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const offset = (Number(page) - 1) * Number(limit);
    const pool = getConnection();

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];

    // If customer, only show their repair orders
    if (userRole === 'customer') {
      whereClause += ' AND ro.Customer_ID = ?';
      params.push(userId);
    } else if (customer_id) {
      whereClause += ' AND ro.Customer_ID = ?';
      params.push(customer_id);
    }

    // If technician, only show their assigned repair orders
    if (userRole === 'technician') {
      whereClause += ' AND ro.Technician_id = ?';
      params.push(userId);
    } else if (technician_id) {
      whereClause += ' AND ro.Technician_id = ?';
      params.push(technician_id);
    }

    if (status) {
      whereClause += ' AND ro.Repair_Status = ?';
      params.push(status);
    }

    const [repairOrders] = await pool.execute(
      `SELECT ro.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email,
       t.Technician_Name, t.Contact_Number as Technician_Contact, t.Email_Address as Technician_Email,
       (SELECT COUNT(*) FROM repair_item WHERE Repair_Order_ID = ro.Repair_Order_ID) as Item_Count,
       (SELECT SUM(Total_Cost) FROM repair_item WHERE Repair_Order_ID = ro.Repair_Order_ID) as Items_Total_Cost
       FROM repair_order ro
       LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
       LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
       ${whereClause}
       ORDER BY ro.Created_At DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    // Format currency
    const formattedOrders = (repairOrders as any[]).map(order => ({
      ...order,
      Estimated_Cost_Formatted: order.Estimated_Cost ? formatCurrency(order.Estimated_Cost) : null,
      Actual_Cost_Formatted: order.Actual_Cost ? formatCurrency(order.Actual_Cost) : null,
      Items_Total_Cost_Formatted: order.Items_Total_Cost ? formatCurrency(order.Items_Total_Cost) : null
    }));

    // Get total count
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM repair_order ro ${whereClause}`,
      params
    );
    const total = (countResult as any[])[0].total;

    const response: ApiResponse = {
      success: true,
      message: 'Repair orders retrieved successfully',
      data: {
        repairOrders: formattedOrders,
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
    console.error('Get repair orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get single repair order
router.get('/:id', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const pool = getConnection();

    let whereClause = 'WHERE ro.Repair_Order_ID = ?';
    const params: any[] = [id];

    // If customer, verify they own this repair order
    if (userRole === 'customer') {
      whereClause += ' AND ro.Customer_ID = ?';
      params.push(userId);
    }

    // If technician, verify they are assigned to this repair order
    if (userRole === 'technician') {
      whereClause += ' AND ro.Technician_id = ?';
      params.push(userId);
    }

    const [repairOrders] = await pool.execute(
      `SELECT ro.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email, c.Address as Customer_Address,
       t.Technician_Name, t.Contact_Number as Technician_Contact, t.Email_Address as Technician_Email
       FROM repair_order ro
       LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
       LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
       ${whereClause}`,
      params
    );

    const repairOrder = (repairOrders as any[])[0];
    if (!repairOrder) {
      return res.status(404).json({
        success: false,
        message: 'Repair order not found'
      });
    }

    // Get repair items
    const [repairItems] = await pool.execute(
      `SELECT ri.*, p.Product_Name, p.Brand, p.Price as Product_Price
       FROM repair_item ri
       LEFT JOIN product p ON ri.Product_Id = p.Product_Id
       WHERE ri.Repair_Order_ID = ?`,
      [id]
    );

    const formattedOrder = {
      ...repairOrder,
      Estimated_Cost_Formatted: repairOrder.Estimated_Cost ? formatCurrency(repairOrder.Estimated_Cost) : null,
      Actual_Cost_Formatted: repairOrder.Actual_Cost ? formatCurrency(repairOrder.Actual_Cost) : null,
      repairItems: (repairItems as any[]).map(item => ({
        ...item,
        Cost_Formatted: formatCurrency(item.Cost),
        Total_Cost_Formatted: formatCurrency(item.Total_Cost)
      }))
    };

    const response: ApiResponse = {
      success: true,
      message: 'Repair order retrieved successfully',
      data: formattedOrder
    };

    res.json(response);
  } catch (error) {
    console.error('Get repair order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update repair order
router.put('/:id', authenticateToken, [
  body('Repair_Status').optional().isIn(['pending', 'in_progress', 'completed', 'cancelled']),
  body('Technician_id').optional().isInt(),
  body('Device_Name').optional().isString(),
  body('Device_Serial_No').optional().isString(),
  body('Repair_Description').optional().isString(),
  body('Status_Update').optional().isString(),
  body('Estimated_Cost').optional().isFloat({ min: 0 }),
  body('Actual_Cost').optional().isFloat({ min: 0 }),
  body('Warranty_Period').optional().isInt({ min: 0 })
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
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const updateData = req.body;
    const pool = getConnection();

    // Check if repair order exists and user has permission
    let whereClause = 'WHERE Repair_Order_ID = ?';
    const checkParams: any[] = [id];

    if (userRole === 'customer') {
      whereClause += ' AND Customer_ID = ?';
      checkParams.push(userId);
    }

    if (userRole === 'technician') {
      whereClause += ' AND Technician_id = ?';
      checkParams.push(userId);
    }

    const [existingOrders] = await pool.execute(
      `SELECT Repair_Order_ID, Customer_ID, Technician_id, Repair_Status FROM repair_order ${whereClause}`,
      checkParams
    );

    if ((existingOrders as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Repair order not found or access denied'
      });
    }

    const repairOrder = (existingOrders as any[])[0];

    // Customers can only update certain fields
    if (userRole === 'customer') {
      const allowedFields = ['Repair_Description', 'Status_Update'];
      const restrictedFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
      if (restrictedFields.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'You can only update repair description and status update'
        });
      }
    }

    // Technicians can update status and actual cost
    if (userRole === 'technician') {
      const allowedFields = ['Repair_Status', 'Status_Update', 'Actual_Cost', 'Repair_Description'];
      const restrictedFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
      if (restrictedFields.length > 0 && restrictedFields[0] !== 'Warranty_Period') {
        return res.status(403).json({
          success: false,
          message: 'You can only update repair status, status update, actual cost, and repair description'
        });
      }
    }

    // Verify technician exists if assigning
    if (updateData.Technician_id) {
      const [technicians] = await pool.execute(
        'SELECT Technician_Id FROM technician WHERE Technician_Id = ? AND Is_Active = 1',
        [updateData.Technician_id]
      );

      if ((technicians as any[]).length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Technician not found or inactive'
        });
      }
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
      `UPDATE repair_order SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?`,
      values
    );

    const response: ApiResponse = {
      success: true,
      message: 'Repair order updated successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Update repair order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete repair order (Admin only, or customer can cancel pending orders)
router.delete('/:id', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const pool = getConnection();

    // Check if repair order exists and user has permission
    let whereClause = 'WHERE Repair_Order_ID = ?';
    const checkParams: any[] = [id];

    if (userRole === 'customer') {
      whereClause += ' AND Customer_ID = ? AND Repair_Status = ?';
      checkParams.push(userId, 'pending');
    }

    const [existingOrders] = await pool.execute(
      `SELECT Repair_Order_ID, Repair_Status FROM repair_order ${whereClause}`,
      checkParams
    );

    if ((existingOrders as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Repair order not found or cannot be deleted'
      });
    }

    // Only admin can actually delete, customers can only cancel
    if (userRole === 'customer') {
      await pool.execute(
        `UPDATE repair_order SET Repair_Status = 'cancelled', Updated_At = CURRENT_TIMESTAMP WHERE Repair_Order_ID = ?`,
        [id]
      );
    } else if (userRole === 'admin') {
      // Check if repair order has items
      const [items] = await pool.execute(
        'SELECT COUNT(*) as count FROM repair_item WHERE Repair_Order_ID = ?',
        [id]
      );

      if ((items as any[])[0].count > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete repair order with items. Cancel it instead.'
        });
      }

      await pool.execute(
        'DELETE FROM repair_order WHERE Repair_Order_ID = ?',
        [id]
      );
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: userRole === 'customer' ? 'Repair order cancelled successfully' : 'Repair order deleted successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Delete repair order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;

