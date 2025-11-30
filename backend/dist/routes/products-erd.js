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
const idGenerator_1 = require("../utils/idGenerator");
const router = express_1.default.Router();
// Get all products with optional filtering (ERD schema)
router.get('/', [
    (0, express_validator_1.query)('category').optional().isInt(),
    (0, express_validator_1.query)('search').optional().isString(),
    (0, express_validator_1.query)('min_price').optional().isFloat(),
    (0, express_validator_1.query)('max_price').optional().isFloat(),
    (0, express_validator_1.query)('in_stock').optional().isBoolean().toBoolean(),
    (0, express_validator_1.query)('page').optional().isInt({ min: 1 }),
    (0, express_validator_1.query)('limit').optional().isInt({ min: 1, max: 100 })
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
        const { category, search, min_price, max_price, in_stock, page = 1, limit = 20 } = req.query;
        const pool = (0, database_1.getConnection)();
        let query = `
      SELECT 
        p.*, 
        COALESCE(sc.Subcategory_Name, sc2.Subcategory_Name, c.Category_Name) as category_name
      FROM product p 
      LEFT JOIN subcategory sc ON p.Subcategory_ID = sc.Subcategory_ID
      /* Older rows may have subcategory id stored in Category_Id */
      LEFT JOIN subcategory sc2 ON p.Category_Id = sc2.Subcategory_ID
      LEFT JOIN category c ON p.Category_Id = c.Category_ID 
      WHERE 1=1
    `;
        const params = [];
        // Add filters
        if (category) {
            query += ' AND (p.Subcategory_ID = ? OR p.Category_Id = ?)';
            params.push(category, category);
        }
        if (search) {
            query += ' AND (p.Product_Name LIKE ? OR p.Description LIKE ? OR p.SKU LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        if (min_price) {
            query += ' AND p.Price >= ?';
            params.push(min_price);
        }
        if (max_price) {
            query += ' AND p.Price <= ?';
            params.push(max_price);
        }
        // Safely coerce in_stock to boolean to satisfy TypeScript and runtime
        const inStockFlag = req.query.in_stock === true ||
            req.query.in_stock === 'true' ||
            req.query.in_stock === 1 ||
            req.query.in_stock === '1';
        if (inStockFlag) {
            query += ' AND p.Quantity > 0';
        }
        // Add pagination
        const offset = (Number(page) - 1) * Number(limit);
        query += ' ORDER BY p.Created_At DESC LIMIT ? OFFSET ?';
        params.push(Number(limit), offset);
        const [products] = await pool.execute(query, params);
        // Format currency in response and generate Product_Code if missing
        const formattedProducts = await Promise.all(products.map(async (product) => {
            // If Product_Code doesn't exist, generate it based on Product_Id
            let productCode = product.Product_Code;
            if (!productCode) {
                const number = product.Product_Id;
                productCode = `prd${String(number).padStart(3, '0')}`;
            }
            // CRITICAL: Must explicitly preserve Is_Active = 0 (unavailable products)
            // Handle all possible formats: 0, 1, '0', '1', false, true, null, undefined
            let isActiveNum;
            if (product.Is_Active === 0 || product.Is_Active === '0' || product.Is_Active === false) {
                isActiveNum = 0; // Explicitly set to 0 for unavailable
            }
            else if (product.Is_Active === 1 || product.Is_Active === '1' || product.Is_Active === true) {
                isActiveNum = 1; // Set to 1 for available
            }
            else if (product.Is_Active !== null && product.Is_Active !== undefined) {
                isActiveNum = Number(product.Is_Active); // Convert to number
            }
            else {
                isActiveNum = 1; // Default to 1 if null/undefined
            }
            return {
                ...product,
                id: product.Product_Id,
                name: product.Product_Name,
                description: product.Description,
                sku: product.SKU,
                price: parseFloat(product.Price) || 0,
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
                // CRITICAL: Preserve Is_Active = 0 explicitly
                Is_Active: isActiveNum,
                is_active: isActiveNum === 1,
                created_at: product.Created_At,
                updated_at: product.Updated_At,
                price_formatted: (0, currency_1.formatCurrency)(product.Price),
                cost_price_formatted: product.Cost_Price ? (0, currency_1.formatCurrency)(product.Cost_Price) : null,
                product_code: productCode,
                // Device specifications
                device_type: product.Device_Type,
                processor: product.Processor,
                ram_gb: product.RAM_GB,
                storage_type: product.Storage_Type,
                storage_capacity_gb: product.Storage_Capacity_GB,
                graphics_card: product.Graphics_Card,
                screen_size: product.Screen_Size,
                operating_system: product.Operating_System,
            };
        }));
        // Get total count for pagination (admin sees all products regardless of Is_Active)
        let countQuery = 'SELECT COUNT(*) as total FROM product p WHERE 1=1';
        const countParams = [];
        if (category) {
            countQuery += ' AND (p.Subcategory_ID = ? OR p.Category_Id = ?)';
            countParams.push(category, category);
        }
        if (search) {
            countQuery += ' AND (p.Product_Name LIKE ? OR p.Description LIKE ? OR p.SKU LIKE ?)';
            const searchTerm = `%${search}%`;
            countParams.push(searchTerm, searchTerm, searchTerm);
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
                    page: Number(page),
                    limit: Number(limit),
                    total,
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
// Get single product (ERD schema)
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [products] = await pool.execute(`SELECT 
         p.*, 
         COALESCE(sc.Subcategory_Name, sc2.Subcategory_Name, c.Category_Name) as category_name,
         c.Description as Category_Description
       FROM product p 
       LEFT JOIN subcategory sc ON p.Subcategory_ID = sc.Subcategory_ID
       LEFT JOIN subcategory sc2 ON p.Category_Id = sc2.Subcategory_ID
       LEFT JOIN category c ON p.Category_Id = c.Category_ID 
       WHERE p.Product_Id = ?`, [id]);
        const product = products[0];
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        // Format and map ERD schema to frontend format
        // Generate Product_Code if missing
        let productCode = product.Product_Code;
        if (!productCode) {
            const number = product.Product_Id;
            productCode = `prd${String(number).padStart(3, '0')}`;
        }
        const formattedProduct = {
            ...product,
            id: product.Product_Id,
            name: product.Product_Name,
            description: product.Description,
            sku: product.SKU,
            price: parseFloat(product.Price) || 0,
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
            price_formatted: (0, currency_1.formatCurrency)(product.Price),
            cost_price_formatted: product.Cost_Price ? (0, currency_1.formatCurrency)(product.Cost_Price) : null,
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
// Create new product (Admin only) - ERD schema
router.post('/', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Product_Name').trim().notEmpty(),
    (0, express_validator_1.body)('SKU').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Price').isFloat({ min: 0 }),
    (0, express_validator_1.body)('Category_Id').optional({ checkFalsy: true, nullable: true }).isInt(),
    (0, express_validator_1.body)('Description').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Cost_Price').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 }),
    (0, express_validator_1.body)('Quantity').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0 }),
    (0, express_validator_1.body)('Min_Stock_Level').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0 }),
    (0, express_validator_1.body)('Brand').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Image_URL').optional({ checkFalsy: true, nullable: true }).isString(),
    // NEW: Device specification fields
    (0, express_validator_1.body)('Device_Type').optional({ checkFalsy: true, nullable: true }).isIn(['laptop', 'desktop', 'component', 'accessory', 'other']),
    (0, express_validator_1.body)('Processor').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('RAM_GB').optional({ checkFalsy: true, nullable: true }).isInt({ min: 1, max: 256 }),
    (0, express_validator_1.body)('Storage_Type').optional({ checkFalsy: true, nullable: true }).isIn(['HDD', 'SSD', 'NVMe', 'Hybrid', 'None']),
    (0, express_validator_1.body)('Storage_Capacity_GB').optional({ checkFalsy: true, nullable: true }).isInt({ min: 1 }),
    (0, express_validator_1.body)('Graphics_Card').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Screen_Size').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 10, max: 32 }),
    (0, express_validator_1.body)('Operating_System').optional({ checkFalsy: true, nullable: true }).isString(),
    // Warranty fields
    (0, express_validator_1.body)('Warranty_Year').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0, max: 10 }),
    (0, express_validator_1.body)('Warranty_Month').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0, max: 11 }),
    (0, express_validator_1.body)('Warranty_Details').optional({ checkFalsy: true, nullable: true }).isString(),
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
        const { Product_Name, Description, Category_Id, SKU, Price, Cost_Price, Quantity = 0, Min_Stock_Level = 5, Image_URL, Brand, 
        // NEW: Device specification fields
        Device_Type, Processor, RAM_GB, Storage_Type, Storage_Capacity_GB, Graphics_Card, Screen_Size, Operating_System, 
        // Warranty fields
        Warranty_Year, Warranty_Month, Warranty_Details } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if SKU already exists (if provided)
        if (SKU) {
            const [existingProducts] = await pool.execute('SELECT Product_Id FROM product WHERE SKU = ?', [SKU]);
            if (existingProducts.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Product with this SKU already exists'
                });
            }
        }
        // Calculate Amount (Price * Quantity). Guard against overflow based on DECIMAL(10,2) max (99,999,999.99).
        let Amount = Number(Price) * Number(Quantity ?? 0);
        if (!isFinite(Amount) || isNaN(Amount) || Math.abs(Amount) > 99999999.99) {
            Amount = null;
        }
        // Generate product code (prd001, prd002, etc.)
        const productCode = await (0, idGenerator_1.generateProductId)();
        // Normalize optional/nullable fields to avoid passing undefined to MySQL
        const descriptionValue = (typeof Description === 'string' && Description.trim() !== '') ? Description.trim() : null;
        let categoryIdValue = Category_Id ?? null;
        let subcategoryIdValue = Category_Id ?? null;
        let skuValue = (typeof SKU === 'string' && SKU.trim() !== '') ? SKU.trim() : (SKU ?? null);
        const costPriceValue = (Cost_Price !== undefined && Cost_Price !== null) ? Cost_Price : null;
        const imageUrlValue = (typeof Image_URL === 'string' && Image_URL.trim() !== '') ? Image_URL.trim() : null;
        const brandValue = (typeof Brand === 'string' && Brand.trim() !== '') ? Brand.trim() : null;
        // NEW: Normalize specification fields
        const deviceTypeValue = (typeof Device_Type === 'string' && Device_Type.trim() !== '') ? Device_Type.trim() : null;
        const processorValue = (typeof Processor === 'string' && Processor.trim() !== '') ? Processor.trim() : null;
        const ramGbValue = (RAM_GB !== undefined && RAM_GB !== null) ? RAM_GB : null;
        const storageTypeValue = (typeof Storage_Type === 'string' && Storage_Type.trim() !== '') ? Storage_Type.trim() : null;
        const storageCapacityValue = (Storage_Capacity_GB !== undefined && Storage_Capacity_GB !== null) ? Storage_Capacity_GB : null;
        const graphicsCardValue = (typeof Graphics_Card === 'string' && Graphics_Card.trim() !== '') ? Graphics_Card.trim() : null;
        const screenSizeValue = (Screen_Size !== undefined && Screen_Size !== null) ? Screen_Size : null;
        const operatingSystemValue = (typeof Operating_System === 'string' && Operating_System.trim() !== '') ? Operating_System.trim() : null;
        // Normalize warranty fields
        const warrantyYearValue = (Warranty_Year !== undefined && Warranty_Year !== null) ? Warranty_Year : null;
        const warrantyMonthValue = (Warranty_Month !== undefined && Warranty_Month !== null) ? Warranty_Month : null;
        const warrantyDetailsValue = (typeof Warranty_Details === 'string' && Warranty_Details.trim() !== '') ? Warranty_Details.trim() : null;
        // If a category id is provided, verify it exists in legacy 'category' table.
        // If not, attempt to map from subcategory → parent name → legacy category row.
        // If still not found, set to NULL to avoid FK violations.
        if (subcategoryIdValue) {
            try {
                // Resolve to parent legacy category by subcategory -> parent name
                const [subRows] = await pool.execute(`SELECT s.Subcategory_ID, s.Parent_Category_ID, p.Parent_Category_Name
           FROM subcategory s
           LEFT JOIN parent_category p ON p.Parent_Category_ID = s.Parent_Category_ID
           WHERE s.Subcategory_ID = ?`, [subcategoryIdValue]);
                if (subRows.length > 0) {
                    const parentName = subRows[0].Parent_Category_Name;
                    const [legacyParent] = await pool.execute('SELECT Category_ID FROM category WHERE Category_Name = ? AND Parent_Category_ID IS NULL', [parentName]);
                    if (legacyParent.length > 0) {
                        categoryIdValue = legacyParent[0].Category_ID;
                    }
                    else {
                        categoryIdValue = null;
                    }
                }
            }
            catch {
                categoryIdValue = null;
            }
        }
        // If SKU not provided, auto-generate a unique SKU
        if (!skuValue) {
            skuValue = await (0, idGenerator_1.generateSku)();
        }
        const insertValues = [
            productCode, // Product_Code
            Product_Name, // Product_Name
            Quantity, // Quantity
            brandValue, // Brand
            deviceTypeValue, // Device_Type
            processorValue, // Processor
            ramGbValue, // RAM_GB
            storageTypeValue, // Storage_Type
            storageCapacityValue, // Storage_Capacity_GB
            graphicsCardValue, // Graphics_Card
            screenSizeValue, // Screen_Size
            operatingSystemValue, // Operating_System
            Price, // Price
            descriptionValue, // Description
            Amount, // Amount
            categoryIdValue, // Category_Id
            skuValue, // SKU
            costPriceValue, // Cost_Price
            Min_Stock_Level, // Min_Stock_Level
            imageUrlValue, // Image_URL
            warrantyYearValue, // Warranty_Year
            warrantyMonthValue, // Warranty_Month
            warrantyDetailsValue, // Warranty_Details
            1, // Is_Active
            subcategoryIdValue // Subcategory_ID
        ];
        const [result] = await pool.execute(`INSERT INTO product (
        Product_Code, Product_Name, Quantity, Brand, Device_Type, Processor, RAM_GB,
        Storage_Type, Storage_Capacity_GB, Graphics_Card, Screen_Size, Operating_System,
        Price, Description, Amount, Category_Id, SKU, Cost_Price, Min_Stock_Level, Image_URL,
        Warranty_Year, Warranty_Month, Warranty_Details,
        Is_Active, Subcategory_ID
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, insertValues);
        const productId = result.insertId;
        const response = {
            success: true,
            message: 'Product created successfully',
            data: {
                Product_Id: productId,
                Product_Code: productCode,
                Product_Name,
                Price_Formatted: (0, currency_1.formatCurrency)(Price)
            }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update product (Admin only) - ERD schema
router.put('/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Product_Name').optional({ checkFalsy: true }).notEmpty().trim(),
    (0, express_validator_1.body)('Price').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 }),
    (0, express_validator_1.body)('Category_Id').optional({ checkFalsy: true, nullable: true }).isInt(),
    (0, express_validator_1.body)('Description').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Cost_Price').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 0 }),
    (0, express_validator_1.body)('Quantity').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0 }),
    (0, express_validator_1.body)('Min_Stock_Level').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0 }),
    (0, express_validator_1.body)('Brand').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Image_URL').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Is_Active').optional({ nullable: true }).custom((value) => {
        // Explicitly allow 0, 1, or null/undefined
        if (value === undefined || value === null)
            return true;
        return value === 0 || value === 1;
    }).withMessage('Is_Active must be 0 or 1'),
    // NEW: Device specification fields
    (0, express_validator_1.body)('Device_Type').optional({ checkFalsy: true, nullable: true }).isIn(['laptop', 'desktop', 'component', 'accessory', 'other']),
    (0, express_validator_1.body)('Processor').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('RAM_GB').optional({ checkFalsy: true, nullable: true }).isInt({ min: 1, max: 256 }),
    (0, express_validator_1.body)('Storage_Type').optional({ checkFalsy: true, nullable: true }).isIn(['HDD', 'SSD', 'NVMe', 'Hybrid', 'None']),
    (0, express_validator_1.body)('Storage_Capacity_GB').optional({ checkFalsy: true, nullable: true }).isInt({ min: 1 }),
    (0, express_validator_1.body)('Graphics_Card').optional({ checkFalsy: true, nullable: true }).isString(),
    (0, express_validator_1.body)('Screen_Size').optional({ checkFalsy: true, nullable: true }).isFloat({ min: 10, max: 32 }),
    (0, express_validator_1.body)('Operating_System').optional({ checkFalsy: true, nullable: true }).isString(),
    // Warranty fields
    (0, express_validator_1.body)('Warranty_Year').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0, max: 10 }),
    (0, express_validator_1.body)('Warranty_Month').optional({ checkFalsy: true, nullable: true }).isInt({ min: 0, max: 11 }),
    (0, express_validator_1.body)('Warranty_Details').optional({ checkFalsy: true, nullable: true }).isString(),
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
        // Check if product exists
        const [existingProducts] = await pool.execute('SELECT Product_Id FROM product WHERE Product_Id = ?', [id]);
        if (existingProducts.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        // Recalculate Amount if Price or Quantity changed. Guard against overflow.
        if (updateData.Price !== undefined || updateData.Quantity !== undefined) {
            const [currentProduct] = await pool.execute('SELECT Price, Quantity FROM product WHERE Product_Id = ?', [id]);
            const current = currentProduct[0];
            const price = updateData.Price !== undefined ? updateData.Price : current.Price;
            const quantity = updateData.Quantity !== undefined ? updateData.Quantity : current.Quantity;
            let newAmount = Number(price) * Number(quantity ?? 0);
            if (!isFinite(newAmount) || isNaN(newAmount) || Math.abs(newAmount) > 99999999.99) {
                newAmount = null;
            }
            updateData.Amount = newAmount;
        }
        // Validate Category_Id - if provided, check if it exists, otherwise set to NULL
        if ('Category_Id' in updateData && updateData.Category_Id) {
            try {
                const [categoryCheck] = await pool.execute('SELECT Category_ID FROM category WHERE Category_ID = ?', [updateData.Category_Id]);
                if (categoryCheck.length === 0) {
                    // Category doesn't exist, set to NULL
                    console.warn(`Category_Id ${updateData.Category_Id} not found, setting to NULL`);
                    updateData.Category_Id = null;
                }
            }
            catch (err) {
                console.error('Category validation error:', err);
                updateData.Category_Id = null;
            }
        }
        // Normalize warranty fields to handle empty strings and 0 values
        if ('Warranty_Year' in updateData) {
            updateData.Warranty_Year = (updateData.Warranty_Year === '' || updateData.Warranty_Year === null) ? null : updateData.Warranty_Year;
        }
        if ('Warranty_Month' in updateData) {
            updateData.Warranty_Month = (updateData.Warranty_Month === '' || updateData.Warranty_Month === null) ? null : updateData.Warranty_Month;
        }
        if ('Warranty_Details' in updateData) {
            updateData.Warranty_Details = (updateData.Warranty_Details === '' || updateData.Warranty_Details === null) ? null : updateData.Warranty_Details;
        }
        // Remove undefined values, but explicitly preserve Is_Active = 0 and warranty fields with 0 values
        const filteredData = Object.fromEntries(Object.entries(updateData).filter(([key, value]) => {
            // Always include Is_Active even if it's 0
            if (key === 'Is_Active' && (value === 0 || value === 1)) {
                return true;
            }
            // Always include warranty fields even if they're 0 or null
            if ((key === 'Warranty_Year' || key === 'Warranty_Month') && (value === 0 || value === null || typeof value === 'number')) {
                return true;
            }
            if (key === 'Warranty_Details' && (value === null || typeof value === 'string')) {
                return true;
            }
            return value !== undefined;
        }));
        if (Object.keys(filteredData).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }
        const setClause = Object.keys(filteredData).map(key => `${key} = ?`).join(', ');
        const values = Object.values(filteredData);
        values.push(id);
        // Debug logging
        console.log('UPDATE Query:', `UPDATE product SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Product_Id = ?`);
        console.log('UPDATE Values:', values);
        console.log('Filtered Data Keys:', Object.keys(filteredData));
        await pool.execute(`UPDATE product SET ${setClause}, Updated_At = CURRENT_TIMESTAMP WHERE Product_Id = ?`, values);
        const response = {
            success: true,
            message: 'Product updated successfully',
            data: { Price_Formatted: updateData.Price ? (0, currency_1.formatCurrency)(updateData.Price) : null }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update product error:', error);
        console.error('Error message:', error.message);
        console.error('Error code:', error.code);
        console.error('SQL State:', error.sqlState);
        console.error('SQL Message:', error.sqlMessage);
        res.status(500).json({
            success: false,
            message: 'Internal server error: ' + (error.message || 'Unknown error'),
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});
// Delete product (Admin only - soft delete) - ERD schema
router.delete('/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        // Hard delete product. Related rows will follow FK rules (CASCADE / SET NULL).
        const [result] = await pool.execute('DELETE FROM product WHERE Product_Id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        const response = {
            success: true,
            message: 'Product deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=products-erd.js.map