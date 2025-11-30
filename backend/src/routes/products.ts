import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { getConnection } from '../utils/database';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { ApiResponse, Product } from '../types';

const router = express.Router();

// Get all products with optional filtering
router.get('/', [
  query('category').optional().isInt(),
  query('search').optional().isString(),
  query('min_price').optional().isFloat(),
  query('max_price').optional().isFloat(),
  query('in_stock').optional().isBoolean(),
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

    const {
      category,
      search,
      min_price,
      max_price,
      in_stock,
      page = 1,
      limit = 20
    } = req.query;

    const pool = getConnection();
    let query = `
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE p.is_active = 1
    `;
    const params: any[] = [];

    // Add filters
    if (category) {
      query += ' AND p.category_id = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (min_price) {
      query += ' AND p.price >= ?';
      params.push(min_price);
    }

    if (max_price) {
      query += ' AND p.price <= ?';
      params.push(max_price);
    }

    if (in_stock === 'true') {
      query += ' AND p.stock_quantity > 0';
    }

    // Add pagination
    const offset = (Number(page) - 1) * Number(limit);
    query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);

    const [products] = await pool.execute(query, params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM products p WHERE p.is_active = 1';
    const countParams: any[] = [];

    if (category) {
      countQuery += ' AND p.category_id = ?';
      countParams.push(category);
    }

    if (search) {
      countQuery += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    if (min_price) {
      countQuery += ' AND p.price >= ?';
      countParams.push(min_price);
    }

    if (max_price) {
      countQuery += ' AND p.price <= ?';
      countParams.push(max_price);
    }

    if (in_stock === 'true') {
      countQuery += ' AND p.stock_quantity > 0';
    }

    const [countResult] = await pool.execute(countQuery, countParams);
    const total = (countResult as any[])[0].total;

    const response: ApiResponse = {
      success: true,
      message: 'Products retrieved successfully',
      data: {
        products,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    };

    res.json(response);
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get single product
router.get('/:id', async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const pool = getConnection();

    const [products] = await pool.execute(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id = ? AND p.is_active = 1`,
      [id]
    );

    const product = (products as any[])[0];
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: 'Product retrieved successfully',
      data: product
    };

    res.json(response);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new product (Admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('name').notEmpty().trim(),
  body('sku').notEmpty().trim(),
  body('price').isFloat({ min: 0 }),
  body('category_id').optional().isInt(),
  body('description').optional().isString(),
  body('cost_price').optional().isFloat({ min: 0 }),
  body('stock_quantity').optional().isInt({ min: 0 }),
  body('min_stock_level').optional().isInt({ min: 0 })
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
      name,
      description,
      category_id,
      sku,
      price,
      cost_price,
      stock_quantity = 0,
      min_stock_level = 5,
      image_url,
      specifications
    } = req.body;

    const pool = getConnection();

    // Check if SKU already exists
    const [existingProducts] = await pool.execute(
      'SELECT id FROM products WHERE sku = ?',
      [sku]
    );

    if ((existingProducts as any[]).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Product with this SKU already exists'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO products (name, description, category_id, sku, price, cost_price, 
       stock_quantity, min_stock_level, image_url, specifications) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description, category_id, sku, price, cost_price, stock_quantity, 
       min_stock_level, image_url, JSON.stringify(specifications)]
    );

    const productId = (result as any).insertId;

    const response: ApiResponse = {
      success: true,
      message: 'Product created successfully',
      data: { id: productId }
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update product (Admin only)
router.put('/:id', authenticateToken, requireAdmin, [
  body('name').optional().notEmpty().trim(),
  body('price').optional().isFloat({ min: 0 }),
  body('category_id').optional().isInt(),
  body('description').optional().isString(),
  body('cost_price').optional().isFloat({ min: 0 }),
  body('stock_quantity').optional().isInt({ min: 0 }),
  body('min_stock_level').optional().isInt({ min: 0 })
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

    const pool = getConnection();

    // Check if product exists
    const [existingProducts] = await pool.execute(
      'SELECT id FROM products WHERE id = ?',
      [id]
    );

    if ((existingProducts as any[]).length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Build update query
    const setClause = Object.keys(filteredData).map(key => `${key} = ?`).join(', ');
    const values = Object.values(filteredData);

    // Handle specifications JSON
    if (filteredData.specifications) {
      const specIndex = values.indexOf(filteredData.specifications);
      values[specIndex] = JSON.stringify(filteredData.specifications);
    }

    values.push(id);

    await pool.execute(
      `UPDATE products SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    const response: ApiResponse = {
      success: true,
      message: 'Product updated successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete product (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const pool = getConnection();

    // Soft delete by setting is_active to false
    const [result] = await pool.execute(
      'UPDATE products SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const response: ApiResponse = {
      success: true,
      message: 'Product deleted successfully'
    };

    res.json(response);
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get categories
router.get('/categories/all', async (req: express.Request, res: express.Response) => {
  try {
    const pool = getConnection();

    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE is_active = 1 ORDER BY name'
    );

    const response: ApiResponse = {
      success: true,
      message: 'Categories retrieved successfully',
      data: categories
    };

    res.json(response);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;


