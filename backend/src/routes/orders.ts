import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { getConnection } from '../utils/database';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { ApiResponse } from '../types';
import { formatCurrency } from '../utils/currency';

const router = express.Router();

// Get all orders
router.get('/', authenticateToken, [
  query('status').optional().isString(),
  query('customer_id').optional().isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isString(),
  query('sku').optional().isString(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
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

    const { status, customer_id, page = 1, limit = 10, search, sku, startDate, endDate } = req.query;
    console.log('GET /orders query:', req.query); // DEBUG LOG
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const offset = (Number(page) - 1) * Number(limit);
    const pool = getConnection();

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];

    // If customer, only show their orders
    if (userRole === 'customer') {
      whereClause += ' AND o.custome_id = ?';
      params.push(userId);
    } else if (customer_id) {
      whereClause += ' AND o.custome_id = ?';
      params.push(customer_id);
    }

    if (status && status !== 'all') {
      whereClause += ' AND o.order_status = ?';
      params.push(status);
    }

    if (search) {
      whereClause += ' AND (c.Name LIKE ? OR c.email LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (sku) {
      // Search in product table (for main product) or orderdetails (for items)
      // Since the main query joins product p, we can check p.SKU
      // But we also want to check if any item in the order matches the SKU
      whereClause += ` AND (
        p.SKU LIKE ? OR 
        EXISTS (
          SELECT 1 FROM orderdetails od 
          LEFT JOIN product p2 ON od.Product_Id = p2.Product_Id 
          WHERE od.Order_Id = o.order_id AND p2.SKU LIKE ?
        )
      )`;
      const skuTerm = `%${sku}%`;
      params.push(skuTerm, skuTerm);
    }

    if (startDate) {
      whereClause += ' AND DATE(o.Created_At) >= DATE(?)';
      params.push(startDate);
    }

    if (endDate) {
      whereClause += ' AND DATE(o.Created_At) <= DATE(?)';
      params.push(endDate);
    }

    const [orders] = await pool.execute(
      `SELECT o.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email,
       p.Product_Name, p.Brand, p.Price as Product_Price,
       (SELECT COUNT(*) FROM orderdetails od WHERE od.Order_Id = o.order_id) as Item_Count
       FROM \`order\` o
       LEFT JOIN customer c ON o.custome_id = c.customer_Id
       LEFT JOIN product p ON o.Product_Id = p.Product_Id
       ${whereClause}
       ORDER BY o.Created_At DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    // Format currency
    const formattedOrders = (orders as any[]).map(order => ({
      ...order,
      Total_amount_Formatted: formatCurrency(order.Total_amount)
    }));

    // Get total count
    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total 
       FROM \`order\` o 
       LEFT JOIN customer c ON o.custome_id = c.customer_Id
       LEFT JOIN product p ON o.Product_Id = p.Product_Id
       ${whereClause}`,
      params
    );
    const total = (countResult as any[])[0].total;

    const response: ApiResponse = {
      success: true,
      message: 'Orders retrieved successfully',
      data: {
        orders: formattedOrders,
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
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get single order
router.get('/:id', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const pool = getConnection();

    let whereClause = 'WHERE o.order_id = ?';
    const params: any[] = [id];

    // If customer, verify they own this order
    if (userRole === 'customer') {
      whereClause += ' AND o.custome_id = ?';
      params.push(userId);
    }

    const [orders] = await pool.execute(
      `SELECT o.*, 
       c.Name as Customer_Name, c.Contact_number as Customer_Contact, c.email as Customer_Email, c.Address as Customer_Address,
       p.Product_Name, p.Brand, p.Price as Product_Price, p.Description as Product_Description
       FROM \`order\` o
       LEFT JOIN customer c ON o.custome_id = c.customer_Id
       LEFT JOIN product p ON o.Product_Id = p.Product_Id
       ${whereClause}`,
      params
    );

    const order = (orders as any[])[0];
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Get order details
    const [orderDetails] = await pool.execute(
      `SELECT od.*, p.Product_Name, p.Brand, p.Price as Product_Price
       FROM orderdetails od
       LEFT JOIN product p ON od.Product_Id = p.Product_Id
       WHERE od.Order_Id = ?`,
      [id]
    );

    const formattedOrder = {
      ...order,
      Total_amount_Formatted: formatCurrency(order.Total_amount),
      orderDetails: (orderDetails as any[]).map(od => ({
        ...od,
        Unit_price_Formatted: formatCurrency(od.Unit_price),
        Total_Price_Formatted: formatCurrency(od.Total_Price)
      }))
    };

    const response: ApiResponse = {
      success: true,
      message: 'Order retrieved successfully',
      data: formattedOrder
    };

    res.json(response);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new order
router.post('/', authenticateToken, [
  body('custome_id').optional().isInt(),
  body('Product_Id').optional().isInt(),
  body('Total_amount').isFloat({ min: 0 }),
  body('Quantity').optional().isInt({ min: 1 }),
  body('Product_Name').optional().isString(),
  body('Shipping_Address').optional().isString(),
  body('Billing_Address').optional().isString(),
  body('Payment_Method').optional().isString(),
  body('Payment_Status').optional().isIn(['pending', 'paid', 'failed', 'refunded']),
  body('Notes').optional().isString(),
  body('order_status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])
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
      custome_id,
      Product_Id,
      Total_amount,
      Quantity,
      Product_Name,
      Shipping_Address,
      Billing_Address,
      Payment_Method,
      Payment_Status,
      Notes,
      order_status
    } = req.body;

    const pool = getConnection();
    const customerId = custome_id || (req.user?.role === 'customer' ? req.user?.id : null);

    if (!customerId) {
      return res.status(400).json({
        success: false,
        message: 'Customer ID is required'
      });
    }

    // Verify customer exists
    const [customers] = await pool.execute(
      'SELECT customer_Id FROM customer WHERE customer_Id = ?',
      [customerId]
    );

    if ((customers as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO \`order\` (custome_id, Product_Id, Total_amount, Quantity, Product_Name, 
                             Shipping_Address, Billing_Address, Payment_Method, Payment_Status, 
                             Notes, order_status, order_date) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [customerId, Product_Id, Total_amount, Quantity, Product_Name, Shipping_Address,
        Billing_Address, Payment_Method, Payment_Status || 'pending', Notes,
        order_status || 'pending']
    );

    const orderId = (result as any).insertId;

    const response: ApiResponse = {
      success: true,
      message: 'Order created successfully',
      data: { order_id: orderId }
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update order
router.put('/:id', authenticateToken, [
  body('order_status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
  body('Total_amount').optional().isFloat({ min: 0 }),
  body('Quantity').optional().isInt({ min: 1 }),
  body('Shipping_Address').optional().isString(),
  body('Billing_Address').optional().isString(),
  body('Payment_Method').optional().isString(),
  body('Payment_Status').optional().isIn(['pending', 'paid', 'failed', 'refunded']),
  body('Notes').optional().isString()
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

    // Check if order exists and user has permission
    let whereClause = 'WHERE order_id = ?';
    const checkParams: any[] = [id];

    if (userRole === 'customer') {
      whereClause += ' AND custome_id = ?';
      checkParams.push(userId);
    }

    const [existingOrders] = await pool.execute(
      `SELECT order_id, custome_id FROM \`order\` ${whereClause}`,
      checkParams
    );

    if ((existingOrders as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found or access denied'
      });
    }

    // Customers can only update certain fields
    if (userRole === 'customer') {
      const allowedFields = ['Shipping_Address', 'Billing_Address', 'Notes'];
      const restrictedFields = Object.keys(updateData).filter(key => !allowedFields.includes(key));
      if (restrictedFields.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'You can only update shipping address, billing address, and notes'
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
      `UPDATE \`order\` SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?`,
      values
    );

    const response: ApiResponse = {
      success: true,
      message: 'Order updated successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete order (Admin only, or customer can cancel pending orders)
router.delete('/:id', authenticateToken, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.id;
    const pool = getConnection();

    // Check if order exists and user has permission
    let whereClause = 'WHERE order_id = ?';
    const checkParams: any[] = [id];

    if (userRole === 'customer') {
      whereClause += ' AND custome_id = ? AND order_status = ?';
      checkParams.push(userId, 'pending');
    }

    const [existingOrders] = await pool.execute(
      `SELECT order_id, order_status FROM \`order\` ${whereClause}`,
      checkParams
    );

    if ((existingOrders as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found or cannot be deleted'
      });
    }

    // Customers can only cancel pending orders
    if (userRole === 'customer') {
      await pool.execute(
        `UPDATE \`order\` SET order_status = 'cancelled', Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?`,
        [id]
      );
    } else {
      // Admin can delete orders (but usually soft delete by cancelling)
      await pool.execute(
        `UPDATE \`order\` SET order_status = 'cancelled', Updated_At = CURRENT_TIMESTAMP WHERE order_id = ?`,
        [id]
      );
    }

    const response: ApiResponse = {
      success: true,
      message: userRole === 'customer' ? 'Order cancelled successfully' : 'Order deleted successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Delete order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;
