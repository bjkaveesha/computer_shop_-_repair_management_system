"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const auth_1 = require("../middleware/auth");
const database_1 = require("../utils/database");
const router = express_1.default.Router();
// Get all products from ERD database
router.get('/products', async (req, res) => {
    try {
        const { category, search, min_price, max_price, in_stock, page = 1, limit = 100 } = req.query;
        const pool = (0, database_1.getConnection)();
        // Build query with filters
        let query = `
      SELECT p.*, 
        COALESCE(sc.Subcategory_Name, c.Category_Name) as category_name
      FROM product p 
      LEFT JOIN subcategory sc ON p.Subcategory_ID = sc.Subcategory_ID
      LEFT JOIN category c ON p.Category_Id = c.Category_ID 
      WHERE p.Is_Active = 1
    `;
        const params = [];
        if (category) {
            /**
             * Category filtering rules:
             * - If the selected id is a subcategory id -> match Category_Id or Subcategory_ID directly
             * - If the selected id is a parent category id -> match any products whose Subcategory
             *   has Parent_Category_ID = given id.
             *
             * To support both in a single query we:
             *  1) Match direct Category_Id / Subcategory_ID
             *  2) OR match Subcategory_ID IN (SELECT Subcategory_ID FROM subcategory WHERE Parent_Category_ID = :category)
             */
            query += `
        AND (
          p.Category_Id = ?
          OR p.Subcategory_ID = ?
          OR p.Subcategory_ID IN (
            SELECT sc2.Subcategory_ID
            FROM subcategory sc2
            WHERE sc2.Parent_Category_ID = ?
          )
        )
      `;
            params.push(category, category, category);
        }
        if (search) {
            query += ' AND (p.Product_Name LIKE ? OR p.Description LIKE ? OR p.SKU LIKE ? OR p.Brand LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }
        if (min_price) {
            query += ' AND p.Price >= ?';
            params.push(min_price);
        }
        if (max_price) {
            query += ' AND p.Price <= ?';
            params.push(max_price);
        }
        if (in_stock === 'true') {
            query += ' AND p.Quantity > 0';
        }
        const offset = (Number(page) - 1) * Number(limit);
        query += ' ORDER BY p.Created_At DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), offset);
        const [products] = await pool.execute(query, params);
        // Map database fields to frontend-friendly format
        const formattedProducts = products.map((product) => {
            const productCode = product.Product_Code || `prd${String(product.Product_Id).padStart(3, '0')}`;
            return {
                ...product,
                id: product.Product_Id,
                name: product.Product_Name,
                description: product.Description,
                sku: product.SKU,
                price: product.Price ? parseFloat(product.Price) : 0,
                stock_quantity: product.Quantity || 0,
                min_stock_level: product.Min_Stock_Level || 0,
                cost_price: product.Cost_Price ? parseFloat(product.Cost_Price) : null,
                image_url: product.Image_URL,
                category_name: product.category_name,
                category_id: product.Category_Id || product.Subcategory_ID,
                brand: product.Brand,
                warranty_year: product.Warranty_Year,
                warranty_month: product.Warranty_Month,
                warranty_details: product.Warranty_Details,
                is_active: product.Is_Active === 1,
                created_at: product.Created_At,
                updated_at: product.Updated_At,
                product_code: productCode,
                // Device specifications
                device_type: product.Device_Type,
                processor: product.Processor,
                ram_gb: product.RAM_GB,
                storage_type: product.Storage_Type,
                storage_capacity_gb: product.Storage_Capacity_GB,
                graphics_card: product.Graphics_Card,
                screen_size: product.Screen_Size,
                operating_system: product.Operating_System
            };
        });
        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) as total FROM product p WHERE p.Is_Active = 1';
        const countParams = [];
        if (category) {
            countQuery += ' AND (p.Category_Id = ? OR p.Subcategory_ID = ?)';
            countParams.push(category, category);
        }
        if (search) {
            countQuery += ' AND (p.Product_Name LIKE ? OR p.Description LIKE ? OR p.SKU LIKE ? OR p.Brand LIKE ?)';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }
        if (min_price) {
            countQuery += ' AND p.Price >= ?';
            countParams.push(min_price);
        }
        if (max_price) {
            countQuery += ' AND p.Price <= ?';
            countParams.push(max_price);
        }
        if (in_stock === 'true') {
            countQuery += ' AND p.Quantity > 0';
        }
        const [countResult] = await pool.execute(countQuery, countParams);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Products retrieved successfully',
            data: {
                products: formattedProducts,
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
        console.error('Get products error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create order (customer)
router.post('/orders', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Product_Id').isInt(),
    (0, express_validator_1.body)('Quantity').isInt({ min: 1 }),
    (0, express_validator_1.body)('Shipping_Address').optional().isString(),
    (0, express_validator_1.body)('Billing_Address').optional().isString(),
    (0, express_validator_1.body)('Payment_Method').optional().isString(),
    (0, express_validator_1.body)('Notes').optional().isString()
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
        const { Product_Id, Quantity, Shipping_Address, Billing_Address, Payment_Method, Notes } = req.body;
        const customerId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Fetch product to compute amount and verify stock
        const [products] = await pool.execute(`SELECT Product_Id, Product_Name, Price, Quantity 
       FROM product WHERE Product_Id = ? AND Is_Active = 1`, [Product_Id]);
        const product = products[0];
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        if (product.Quantity < Quantity) {
            return res.status(400).json({ success: false, message: 'Insufficient stock' });
        }
        const totalAmount = Number(product.Price) * Number(Quantity);
        const [result] = await pool.execute(`INSERT INTO \`order\` (custome_id, Product_Id, Total_amount, Quantity, Product_Name, 
                              Shipping_Address, Billing_Address, Payment_Method, Payment_Status, 
                              Notes, order_status, order_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'pending', CURRENT_TIMESTAMP)`, [customerId, Product_Id, totalAmount, Quantity, product.Product_Name, Shipping_Address || null,
            Billing_Address || null, Payment_Method || null, Notes || null]);
        const orderId = result.insertId;
        // Create invoice for the order
        await pool.execute(`INSERT INTO invoice (Order_Id, Invoice_Date, Amount, Total_Amount, Product_Id, Quantity, Warranty_Details, Status)
       VALUES (?, CURDATE(), ?, ?, ?, ?, NULL, 'draft')`, [orderId, totalAmount, totalAmount, Product_Id, Quantity]);
        // reduce stock
        await pool.execute(`UPDATE product SET Quantity = Quantity - ? WHERE Product_Id = ?`, [Quantity, Product_Id]);
        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            data: { order_id: orderId, total_amount: totalAmount }
        });
    }
    catch (error) {
        console.error('Create ERD order error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
// Get product reviews (only approved)
router.get('/products/:id/reviews', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [rows] = await pool.execute(`SELECT f.Feedback_ID as id, f.Product_Id, f.Customer_ID, f.Rating, f.Review as Comment, f.Created_At,
              c.Name as Customer_Name
       FROM feedback f
       LEFT JOIN customer c ON c.customer_Id = f.Customer_ID
       WHERE f.Product_Id = ? AND f.Is_Approved = 1
       ORDER BY f.Created_At DESC`, [id]);
        res.json({ success: true, message: 'Reviews loaded', data: rows });
    }
    catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
// Add a product review (only if customer purchased the product) - pending approval
router.post('/reviews', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Product_Id').isInt(),
    (0, express_validator_1.body)('Rating').isInt({ min: 1, max: 5 }),
    (0, express_validator_1.body)('Comment').optional().isString()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { Product_Id, Rating, Comment } = req.body;
        const customerId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        // Verify customer purchased product (any non-cancelled order)
        const [orders] = await pool.execute(`SELECT order_id FROM \`order\` WHERE custome_id = ? AND Product_Id = ? AND order_status <> 'cancelled' LIMIT 1`, [customerId, Product_Id]);
        if (orders.length === 0) {
            return res.status(403).json({ success: false, message: 'You can review only purchased products' });
        }
        // Pull item name (product name) for Item_Name
        const [prods] = await pool.execute('SELECT Product_Name FROM product WHERE Product_Id = ?', [Product_Id]);
        const itemName = prods[0]?.Product_Name || null;
        await pool.execute(`INSERT INTO feedback (Product_Id, Customer_ID, Item_Name, Review, Rating, Is_Approved)
       VALUES (?, ?, ?, ?, ?, 0)`, [Product_Id, customerId, itemName, Comment || null, Rating]);
        res.status(201).json({ success: true, message: 'Review submitted and awaits approval' });
    }
    catch (error) {
        console.error('Create review error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
// Get single product
router.get('/products/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [products] = await pool.execute(`
      SELECT p.*, 
        COALESCE(sc.Subcategory_Name, c.Category_Name) as category_name,
        c.Description as Category_Description
      FROM product p 
      LEFT JOIN subcategory sc ON p.Subcategory_ID = sc.Subcategory_ID
      LEFT JOIN category c ON p.Category_Id = c.Category_ID 
      WHERE p.Product_Id = ? AND p.Is_Active = 1
    `, [id]);
        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        const product = products[0];
        const productCode = product.Product_Code || `prd${String(product.Product_Id).padStart(3, '0')}`;
        // Map database fields to frontend format
        const formattedProduct = {
            ...product,
            id: product.Product_Id,
            name: product.Product_Name,
            description: product.Description,
            sku: product.SKU,
            price: product.Price ? parseFloat(product.Price) : 0,
            stock_quantity: product.Quantity || 0,
            min_stock_level: product.Min_Stock_Level || 0,
            cost_price: product.Cost_Price ? parseFloat(product.Cost_Price) : null,
            image_url: product.Image_URL,
            category_name: product.category_name,
            category_id: product.Category_Id || product.Subcategory_ID,
            brand: product.Brand,
            warranty_year: product.Warranty_Year,
            warranty_month: product.Warranty_Month,
            warranty_details: product.Warranty_Details,
            is_active: product.Is_Active === 1,
            created_at: product.Created_At,
            updated_at: product.Updated_At,
            product_code: productCode,
            // Device specifications
            device_type: product.Device_Type,
            processor: product.Processor,
            ram_gb: product.RAM_GB,
            storage_type: product.Storage_Type,
            storage_capacity_gb: product.Storage_Capacity_GB,
            graphics_card: product.Graphics_Card,
            screen_size: product.Screen_Size,
            operating_system: product.Operating_System
        };
        const response = {
            success: true,
            message: 'Product retrieved successfully',
            data: formattedProduct
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get product error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get all orders
router.get('/orders', auth_1.authenticateToken, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        let whereClause = '';
        let params = [];
        if (status) {
            whereClause += ' AND o.order_status = ?';
            params.push(status);
        }
        // If customer, only show their orders
        if (userRole === 'customer') {
            whereClause += ' AND o.custome_id = ?';
            params.push(userId);
        }
        const [orders] = await pool.execute(`
      SELECT o.*, c.Name as Customer_Name, c.Contact_number, c.email as Customer_Email,
             p.Product_Name, p.Brand, p.Price
      FROM \`order\` o
      LEFT JOIN customer c ON o.custome_id = c.customer_Id
      LEFT JOIN product p ON o.Product_Id = p.Product_Id
      WHERE 1=1 ${whereClause}
      ORDER BY o.Created_At DESC
      LIMIT ? OFFSET ?
    `, [...params, Number(limit), Number(offset)]);
        // Get total count
        const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total 
      FROM \`order\` o
      WHERE 1=1 ${whereClause}
    `, params);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Orders retrieved successfully',
            data: {
                orders,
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
        console.error('Get orders error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get all repair orders
router.get('/repairs', auth_1.authenticateToken, async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const userRole = req.user?.role;
        const userId = req.user?.id;
        const pool = (0, database_1.getConnection)();
        let whereClause = '';
        let params = [];
        if (status) {
            whereClause += ' AND ro.Repair_Status = ?';
            params.push(status);
        }
        // If customer, only show their repair orders
        if (userRole === 'customer') {
            whereClause += ' AND ro.Customer_ID = ?';
            params.push(userId);
        }
        // If technician, only show their assigned repair orders
        if (userRole === 'technician') {
            whereClause += ' AND ro.Technician_id = ?';
            params.push(userId);
        }
        const [repairOrders] = await pool.execute(`
      SELECT ro.*, c.Name as Customer_Name, c.Contact_number, c.email as Customer_Email,
             t.Technician_Name, t.Contact_Number as Technician_Contact, t.Email_Address as Technician_Email
      FROM repair_order ro
      LEFT JOIN customer c ON ro.Customer_ID = c.customer_Id
      LEFT JOIN technician t ON ro.Technician_id = t.Technician_Id
      WHERE 1=1 ${whereClause}
      ORDER BY ro.Created_At DESC
      LIMIT ? OFFSET ?
    `, [...params, Number(limit), Number(offset)]);
        // Get total count
        const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total 
      FROM repair_order ro
      WHERE 1=1 ${whereClause}
    `, params);
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Repair orders retrieved successfully',
            data: {
                repairOrders,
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
        console.error('Get repair orders error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create repair order
router.post('/repairs', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Device_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Repair_Description').notEmpty().trim(),
    (0, express_validator_1.body)('Device_Serial_No').optional().trim(),
    (0, express_validator_1.body)('Estimated_Cost').optional().isNumeric(),
    (0, express_validator_1.body)('Warranty_Period').optional().isInt({ min: 0 }),
    (0, express_validator_1.body)('Warranty_Start_Date').optional().isISO8601(),
    (0, express_validator_1.body)('Warranty_Expiry_Date').optional().isISO8601()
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
        const { Device_Name, Repair_Description, Device_Serial_No, Estimated_Cost, Warranty_Period, Warranty_Start_Date, Warranty_Expiry_Date } = req.body;
        const authUserId = req.user?.id;
        const authEmail = req.user?.email;
        const pool = (0, database_1.getConnection)();
        // Resolve valid customer id (prefer token id; fallback to email)
        let customerId = authUserId;
        if (customerId) {
            const [chk] = await pool.execute('SELECT customer_Id FROM customer WHERE customer_Id = ?', [customerId]);
            if (chk.length === 0) {
                customerId = undefined;
            }
        }
        if (!customerId && authEmail) {
            const [byEmail] = await pool.execute('SELECT customer_Id FROM customer WHERE email = ?', [authEmail]);
            if (byEmail.length > 0) {
                customerId = byEmail[0].customer_Id;
            }
        }
        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: 'Customer not found for this account. Please register as a customer before booking a repair.'
            });
        }
        // Compute warranty period from dates if not provided
        let computedWarrantyPeriod = Warranty_Period ?? null;
        if (!computedWarrantyPeriod && Warranty_Start_Date && Warranty_Expiry_Date) {
            const start = new Date(Warranty_Start_Date);
            const end = new Date(Warranty_Expiry_Date);
            if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
                const msPerDay = 24 * 60 * 60 * 1000;
                const diff = Math.max(0, Math.ceil((end.getTime() - start.getTime()) / msPerDay));
                computedWarrantyPeriod = diff;
            }
        }
        const [result] = await pool.execute(`
      INSERT INTO repair_order (Customer_ID, Device_Name, Repair_Description, Device_Serial_No, Estimated_Cost, Warranty_Period)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
            customerId,
            Device_Name,
            Repair_Description,
            (Device_Serial_No ?? null),
            (Estimated_Cost ?? null),
            (computedWarrantyPeriod ?? null)
        ]);
        const repairOrderId = result.insertId;
        const response = {
            success: true,
            message: 'Repair order created successfully',
            data: { Repair_Order_ID: repairOrderId }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create repair order error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get all customers (admin only)
router.get('/customers', auth_1.authenticateToken, async (req, res) => {
    try {
        // Check if user is admin
        if (req.user?.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin role required.'
            });
        }
        const { page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        const [customers] = await pool.execute(`
      SELECT * FROM customer 
      ORDER BY Created_At DESC 
      LIMIT ? OFFSET ?
    `, [Number(limit), Number(offset)]);
        // Get total count
        const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM customer');
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Customers retrieved successfully',
            data: {
                customers,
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
        console.error('Get customers error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get all technicians (admin only)
router.get('/technicians', auth_1.authenticateToken, async (req, res) => {
    try {
        // Check if user is admin
        if (req.user?.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin role required.'
            });
        }
        const { page = 1, limit = 10 } = req.query;
        const offset = (Number(page) - 1) * Number(limit);
        const pool = (0, database_1.getConnection)();
        const [technicians] = await pool.execute(`
      SELECT * FROM technician 
      ORDER BY Created_At DESC 
      LIMIT ? OFFSET ?
    `, [Number(limit), Number(offset)]);
        // Get total count
        const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM technician');
        const total = countResult[0].total;
        const response = {
            success: true,
            message: 'Technicians retrieved successfully',
            data: {
                technicians,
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
// Get categories
router.get('/categories', async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        // Get both parent categories and subcategories
        const [parentCategories] = await pool.execute(`
      SELECT 
        Parent_Category_ID as id,
        Parent_Category_Name as name,
        Description as description,
        Is_Active,
        Created_At,
        'parent' as type
      FROM parent_category 
      WHERE Is_Active = 1
      ORDER BY Parent_Category_Name ASC
    `);
        const [subcategories] = await pool.execute(`
      SELECT 
        Subcategory_ID as id,
        Subcategory_Name as name,
        Parent_Category_ID as parent_id,
        Description as description,
        Is_Active,
        Created_At,
        'subcategory' as type
      FROM subcategory 
      WHERE Is_Active = 1
      ORDER BY Subcategory_Name ASC
    `);
        // Combine both and map to consistent format
        const allCategories = [
            ...parentCategories.map(cat => ({
                id: cat.id,
                name: cat.name,
                description: cat.description,
                is_active: cat.Is_Active === 1,
                created_at: cat.Created_At,
                type: 'parent'
            })),
            ...subcategories.map(cat => ({
                id: cat.id,
                name: cat.name,
                description: cat.description,
                parent_id: cat.parent_id,
                is_active: cat.Is_Active === 1,
                created_at: cat.Created_At,
                type: 'subcategory'
            }))
        ];
        const response = {
            success: true,
            message: 'Categories retrieved successfully',
            data: allCategories
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Dashboard data
router.get('/dashboard', auth_1.authenticateToken, async (req, res) => {
    try {
        const userRole = req.user?.role;
        const pool = (0, database_1.getConnection)();
        let dashboardData = {};
        if (userRole === 'admin') {
            // Admin dashboard - Today's stats
            const today = new Date().toISOString().split('T')[0];
            const [todayOrders] = await pool.execute(`
        SELECT 
          COUNT(*) as today_orders,
          COALESCE(SUM(Total_amount), 0) as today_revenue
        FROM \`order\`
        WHERE DATE(Created_At) = ?
      `, [today]);
            const [todayRepairs] = await pool.execute(`
        SELECT COUNT(*) as today_repairs
        FROM repair_order
        WHERE DATE(Created_At) = ?
      `, [today]);
            const [todayCustomers] = await pool.execute(`
        SELECT COUNT(*) as today_customers
        FROM customer
        WHERE DATE(Created_At) = ?
      `, [today]);
            // This month's stats
            const [monthOrders] = await pool.execute(`
        SELECT 
          COUNT(*) as month_orders,
          COALESCE(SUM(Total_amount), 0) as month_revenue
        FROM \`order\`
        WHERE YEAR(Created_At) = YEAR(CURRENT_DATE)
        AND MONTH(Created_At) = MONTH(CURRENT_DATE)
      `);
            const [monthRepairs] = await pool.execute(`
        SELECT COUNT(*) as month_repairs
        FROM repair_order
        WHERE YEAR(Created_At) = YEAR(CURRENT_DATE)
        AND MONTH(Created_At) = MONTH(CURRENT_DATE)
      `);
            const [monthCustomers] = await pool.execute(`
        SELECT COUNT(*) as month_customers
        FROM customer
        WHERE YEAR(Created_At) = YEAR(CURRENT_DATE)
        AND MONTH(Created_At) = MONTH(CURRENT_DATE)
      `);
            // Alerts
            const [lowStock] = await pool.execute(`
        SELECT COUNT(*) as low_stock
        FROM product
        WHERE Is_Active = 1
        AND Quantity <= Min_Stock_Level
      `);
            const [pendingOrders] = await pool.execute(`
        SELECT COUNT(*) as pending_orders
        FROM \`order\`
        WHERE order_status = 'pending'
      `);
            const [pendingRepairs] = await pool.execute(`
        SELECT COUNT(*) as pending_repairs
        FROM repair_order
        WHERE Repair_Status = 'pending'
      `);
            dashboardData = {
                today: {
                    today_orders: todayOrders[0]?.today_orders || 0,
                    today_revenue: parseFloat(todayOrders[0]?.today_revenue || 0),
                    today_repairs: todayRepairs[0]?.today_repairs || 0,
                    today_customers: todayCustomers[0]?.today_customers || 0,
                },
                this_month: {
                    month_orders: monthOrders[0]?.month_orders || 0,
                    month_revenue: parseFloat(monthOrders[0]?.month_revenue || 0),
                    month_repairs: monthRepairs[0]?.month_repairs || 0,
                    month_customers: monthCustomers[0]?.month_customers || 0,
                },
                alerts: {
                    low_stock: lowStock[0]?.low_stock || 0,
                    pending_orders: pendingOrders[0]?.pending_orders || 0,
                    pending_repairs: pendingRepairs[0]?.pending_repairs || 0,
                }
            };
        }
        else if (userRole === 'technician') {
            // Technician dashboard
            const technicianId = req.user?.id;
            const [repairStats] = await pool.execute(`
        SELECT 
          COUNT(*) as total_repairs,
          SUM(CASE WHEN Repair_Status = 'pending' THEN 1 ELSE 0 END) as pending_repairs,
          SUM(CASE WHEN Repair_Status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_repairs,
          SUM(CASE WHEN Repair_Status = 'completed' THEN 1 ELSE 0 END) as completed_repairs
        FROM repair_order 
        WHERE Technician_id = ?
      `, [technicianId]);
            dashboardData = {
                repairs: repairStats[0]
            };
        }
        else if (userRole === 'customer') {
            // Customer dashboard
            const customerId = req.user?.id;
            const [orderStats] = await pool.execute(`
        SELECT 
          COUNT(*) as total_orders,
          SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
          SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) as delivered_orders
        FROM \`order\` 
        WHERE custome_id = ?
      `, [customerId]);
            const [repairStats] = await pool.execute(`
        SELECT 
          COUNT(*) as total_repairs,
          SUM(CASE WHEN Repair_Status = 'pending' THEN 1 ELSE 0 END) as pending_repairs,
          SUM(CASE WHEN Repair_Status = 'completed' THEN 1 ELSE 0 END) as completed_repairs
        FROM repair_order 
        WHERE Customer_ID = ?
      `, [customerId]);
            dashboardData = {
                orders: orderStats[0],
                repairs: repairStats[0]
            };
        }
        const response = {
            success: true,
            message: 'Dashboard data retrieved successfully',
            data: dashboardData
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create appointment (ERD schema)
router.post('/appointments', auth_1.authenticateToken, [
    (0, express_validator_1.body)('Appointment_Date').notEmpty().withMessage('Appointment date is required'),
    (0, express_validator_1.body)('Appointment_Time').optional().isString(),
    (0, express_validator_1.body)('Reason_Description').notEmpty().withMessage('Reason is required'),
    (0, express_validator_1.body)('Customer_Name').optional().isString(),
    (0, express_validator_1.body)('Contact_Number').optional().isString(),
    (0, express_validator_1.body)('NIC').optional().isString(),
    (0, express_validator_1.body)('Address').optional().isString(),
    (0, express_validator_1.body)('Email_Address').optional().isEmail().normalizeEmail()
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
        const authUserId = req.user?.id;
        const authEmail = req.user?.email;
        const { Customer_Name, Contact_Number, NIC, Address, Email_Address, Reason_Description, Appointment_Date, Appointment_Time } = req.body;
        const pool = (0, database_1.getConnection)();
        // If some fields are missing, try to derive from customer table
        let name = Customer_Name;
        let contact = Contact_Number;
        let nic = NIC;
        let address = Address;
        let email = Email_Address;
        // Resolve a valid customer id (prefer token id; fallback to email)
        let customerId = authUserId;
        if (customerId) {
            const [chk] = await pool.execute('SELECT customer_Id FROM customer WHERE customer_Id = ?', [customerId]);
            if (chk.length === 0) {
                customerId = undefined;
            }
        }
        if (!customerId && authEmail) {
            const [byEmail] = await pool.execute('SELECT customer_Id, Name, Contact_number, email, NIC, Address FROM customer WHERE email = ?', [authEmail]);
            if (byEmail.length > 0) {
                customerId = byEmail[0].customer_Id;
                const c = byEmail[0];
                name = name || c.Name;
                contact = contact || c.Contact_number;
                email = email || c.email;
                nic = nic || c.NIC;
                address = address || c.Address;
            }
        }
        if (!name || !contact || !email) {
            try {
                const [cust] = await pool.execute('SELECT Name, Contact_number, email, NIC, Address FROM customer WHERE customer_Id = ?', [customerId || null]);
                const c = cust[0];
                if (c) {
                    name = name || c.Name;
                    contact = contact || c.Contact_number;
                    email = email || c.email;
                    nic = nic || c.NIC;
                    address = address || c.Address;
                }
            }
            catch (e) {
                // ignore enrichment failure
            }
        }
        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: 'Customer not found for this account. Please register as a customer before scheduling an appointment.'
            });
        }
        const [result] = await pool.execute(`INSERT INTO appointment 
        (Customer_Id, Customer_Name, Contact_Number, NIC, Address, Email_Address, Reason_Description, Appointment_Date, Appointment_Time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            customerId,
            name || null,
            contact || null,
            nic || null,
            address || null,
            email || null,
            Reason_Description,
            Appointment_Date,
            Appointment_Time || null
        ]);
        const appointmentId = result.insertId;
        const response = {
            success: true,
            message: 'Appointment created successfully',
            data: { Appointment_id: appointmentId }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Get appointments (current user or all for admin)
router.get('/appointments', auth_1.authenticateToken, async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        const role = req.user?.role;
        const userId = req.user?.id;
        let where = 'WHERE 1=1';
        const params = [];
        if (role !== 'admin') {
            where += ' AND a.Customer_Id = ?';
            params.push(userId);
        }
        const [rows] = await pool.execute(`SELECT a.* FROM appointment a ${where} ORDER BY a.Appointment_Date DESC, a.Appointment_Time DESC`, params);
        const response = {
            success: true,
            message: 'Appointments retrieved successfully',
            data: rows
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get appointments error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=erd-api.js.map