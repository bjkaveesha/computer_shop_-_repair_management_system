"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const idGenerator_1 = require("../utils/idGenerator");
const router = express_1.default.Router();
// Get all categories
router.get('/', [
    (0, express_validator_1.query)('parent_id').optional().isInt(),
    (0, express_validator_1.query)('include_inactive').optional().isBoolean()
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
        const { parent_id, include_inactive } = req.query;
        const pool = (0, database_1.getConnection)();
        let query = `
      SELECT 
        c.*, 
        parent.Category_Name as Parent_Category_Name,
        (SELECT COUNT(*) FROM category WHERE Parent_Category_ID = c.Category_ID) as SubCategory_Count,
        (SELECT COUNT(*) FROM product WHERE Category_Id = c.Category_ID AND Is_Active = 1) as Product_Count
      FROM category c
      LEFT JOIN category parent ON c.Parent_Category_ID = parent.Category_ID
      WHERE 1=1`;
        const params = [];
        if (!include_inactive || include_inactive === 'false') {
            query += ' AND c.Is_Active = 1';
        }
        if (parent_id) {
            query += ' AND c.Parent_Category_ID = ?';
            params.push(parent_id);
        }
        else if (parent_id === null || parent_id === 'null') {
            query += ' AND c.Parent_Category_ID IS NULL';
        }
        query += ' ORDER BY c.Category_Name ASC';
        const [categories] = await pool.execute(query, params);
        // Generate Category_Code for categories that don't have one
        const formattedCategories = categories.map(category => {
            let categoryCode = category.Category_Code;
            if (!categoryCode) {
                const number = category.Category_ID;
                const isParent = category.Parent_Category_ID == null;
                const prefix = isParent ? 'Pcat' : 'Scat';
                categoryCode = `${prefix}${String(number).padStart(3, '0')}`;
            }
            return {
                ...category,
                Category_Code: categoryCode
            };
        });
        const response = {
            success: true,
            message: 'Categories retrieved successfully',
            data: formattedCategories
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
// ---------------------------
// Split tables API (placed BEFORE '/:id' to avoid route conflicts)
// Parent categories endpoints
router.get('/parents', [
    (0, express_validator_1.query)('include_inactive').optional().isBoolean()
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
        const { include_inactive } = req.query;
        const pool = (0, database_1.getConnection)();
        const params = [];
        let sql = `
      SELECT 
        p.*,
        (SELECT COUNT(*) FROM subcategory s WHERE s.Parent_Category_ID = p.Parent_Category_ID) AS SubCategory_Count,
        (
          SELECT COUNT(*) 
          FROM product pr 
          JOIN subcategory s2 
            ON (pr.Subcategory_ID = s2.Subcategory_ID OR pr.Category_Id = s2.Subcategory_ID)
          WHERE s2.Parent_Category_ID = p.Parent_Category_ID AND pr.Is_Active = 1
        ) AS Product_Count
      FROM parent_category p
      WHERE 1=1
    `;
        if (!include_inactive || include_inactive === 'false') {
            sql += ' AND p.Is_Active = 1';
        }
        sql += ' ORDER BY p.Parent_Category_Name ASC';
        const [rows] = await pool.execute(sql, params);
        const response = {
            success: true,
            message: 'Parent categories retrieved successfully',
            data: rows
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get parent categories error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.post('/parents', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Parent_Category_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { Parent_Category_Name, Description } = req.body;
        const pool = (0, database_1.getConnection)();
        const [dup] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_Name = ?', [Parent_Category_Name]);
        if (dup.length > 0) {
            return res.status(400).json({ success: false, message: 'Parent category with this name already exists' });
        }
        const code = await (0, idGenerator_1.generateCategoryId)('parent');
        const [ins] = await pool.execute(`INSERT INTO parent_category (Parent_Category_Name, Description, Is_Active, Category_Code)
       VALUES (?, ?, 1, ?)`, [Parent_Category_Name, Description ?? null, code]);
        const response = {
            success: true,
            message: 'Parent category created successfully',
            data: { Parent_Category_ID: ins.insertId, Category_Code: code }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create parent category error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.put('/parents/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Parent_Category_Name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Parent category not found' });
        }
        const filtered = Object.fromEntries(Object.entries(req.body).filter(([_, v]) => v !== undefined));
        if (Object.keys(filtered).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update' });
        }
        const set = Object.keys(filtered).map(k => `${k} = ?`).join(', ');
        const vals = [...Object.values(filtered), id];
        await pool.execute(`UPDATE parent_category SET ${set} WHERE Parent_Category_ID = ?`, vals);
        res.json({ success: true, message: 'Parent category updated successfully' });
    }
    catch (error) {
        console.error('Update parent category error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.delete('/parents/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Parent category not found' });
        }
        // Hard delete all related subcategories first (cascade)
        await pool.execute('DELETE FROM subcategory WHERE Parent_Category_ID = ?', [id]);
        // Then hard delete the parent category
        await pool.execute('DELETE FROM parent_category WHERE Parent_Category_ID = ?', [id]);
        res.json({ success: true, message: 'Parent category and related subcategories deleted successfully' });
    }
    catch (error) {
        console.error('Delete parent category error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
// Subcategories endpoints
router.get('/subs', [
    (0, express_validator_1.query)('parent_id').optional().isInt(),
    (0, express_validator_1.query)('include_inactive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { parent_id, include_inactive } = req.query;
        const params = [];
        let sql = `
      SELECT 
        s.*,
        p.Parent_Category_Name,
        (SELECT COUNT(*) FROM product pr WHERE pr.Category_Id = s.Subcategory_ID AND pr.Is_Active = 1) AS Product_Count
      FROM subcategory s
      LEFT JOIN parent_category p ON p.Parent_Category_ID = s.Parent_Category_ID
      WHERE 1=1
    `;
        if (parent_id) {
            sql += ' AND s.Parent_Category_ID = ?';
            params.push(parent_id);
        }
        if (!include_inactive || include_inactive === 'false') {
            sql += ' AND s.Is_Active = 1';
        }
        sql += ' ORDER BY p.Parent_Category_Name ASC, s.Subcategory_Name ASC';
        const pool = (0, database_1.getConnection)();
        const [rows] = await pool.execute(sql, params);
        res.json({ success: true, message: 'Subcategories retrieved successfully', data: rows });
    }
    catch (error) {
        console.error('Get subcategories error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.post('/subs', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Subcategory_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Parent_Category_ID').isInt(),
    (0, express_validator_1.body)('Description').optional().isString(),
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { Subcategory_Name, Parent_Category_ID, Description } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check parent exists
        const [pex] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_ID = ?', [Parent_Category_ID]);
        if (pex.length === 0) {
            return res.status(400).json({ success: false, message: 'Parent category not found' });
        }
        // Check duplicate
        const [dup] = await pool.execute('SELECT Subcategory_ID FROM subcategory WHERE Subcategory_Name = ? AND Parent_Category_ID = ?', [Subcategory_Name, Parent_Category_ID]);
        if (dup.length > 0) {
            return res.status(400).json({ success: false, message: 'Subcategory with this name already exists under this parent' });
        }
        const code = await (0, idGenerator_1.generateCategoryId)('sub');
        const [ins] = await pool.execute(`INSERT INTO subcategory (Subcategory_Name, Description, Parent_Category_ID, Is_Active, Subcategory_Code)
       VALUES (?, ?, ?, 1, ?)`, [Subcategory_Name, Description ?? null, Parent_Category_ID, code]);
        res.status(201).json({ success: true, message: 'Subcategory created successfully', data: { Subcategory_ID: ins.insertId, Subcategory_Code: code } });
    }
    catch (error) {
        console.error('Create subcategory error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.put('/subs/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Subcategory_Name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Parent_Category_ID').optional().isInt(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Subcategory_ID FROM subcategory WHERE Subcategory_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Subcategory not found' });
        }
        const filtered = Object.fromEntries(Object.entries(req.body).filter(([_, v]) => v !== undefined));
        if (Object.keys(filtered).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update' });
        }
        const set = Object.keys(filtered).map(k => `${k} = ?`).join(', ');
        const vals = [...Object.values(filtered), id];
        await pool.execute(`UPDATE subcategory SET ${set} WHERE Subcategory_ID = ?`, vals);
        res.json({ success: true, message: 'Subcategory updated successfully' });
    }
    catch (error) {
        console.error('Update subcategory error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.delete('/subs/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Subcategory_ID FROM subcategory WHERE Subcategory_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Subcategory not found' });
        }
        const [prod] = await pool.execute('SELECT COUNT(*) as cnt FROM product WHERE Category_Id = ? AND Is_Active = 1', [id]);
        if (prod[0].cnt > 0) {
            return res.status(400).json({ success: false, message: 'Cannot delete subcategory with active products' });
        }
        await pool.execute('UPDATE subcategory SET Is_Active = 0 WHERE Subcategory_ID = ?', [id]);
        res.json({ success: true, message: 'Subcategory deleted successfully' });
    }
    catch (error) {
        console.error('Delete subcategory error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
// Get single category (placed AFTER '/parents' and '/subs' to prevent conflicts)
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [categories] = await pool.execute(`SELECT c.*, 
       parent.Category_Name as Parent_Category_Name,
       (SELECT COUNT(*) FROM category WHERE Parent_Category_ID = c.Category_ID) as SubCategory_Count,
       (SELECT COUNT(*) FROM product WHERE Category_Id = c.Category_ID AND Is_Active = 1) as Product_Count
       FROM category c
       LEFT JOIN category parent ON c.Parent_Category_ID = parent.Category_ID
       WHERE c.Category_ID = ?`, [id]);
        const category = categories[0];
        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }
        // Generate Category_Code if missing
        let categoryCode = category.Category_Code;
        if (!categoryCode) {
            const number = category.Category_ID;
            const isParent = category.Parent_Category_ID == null;
            const prefix = isParent ? 'Pcat' : 'Scat';
            categoryCode = `${prefix}${String(number).padStart(3, '0')}`;
        }
        const response = {
            success: true,
            message: 'Category retrieved successfully',
            data: {
                ...category,
                Category_Code: categoryCode
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get category error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Create new category (Admin only)
router.post('/', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Category_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Parent_Category_ID').optional().isInt()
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
        const { Category_Name, Description, Parent_Category_ID } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check if category name already exists (at the same level)
        const [existingCategories] = await pool.execute('SELECT Category_ID FROM category WHERE Category_Name = ? AND (Parent_Category_ID = ? OR (Parent_Category_ID IS NULL AND ? IS NULL))', [Category_Name, Parent_Category_ID ?? null, Parent_Category_ID ?? null]);
        if (existingCategories.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Category with this name already exists at this level'
            });
        }
        // Verify parent category exists if provided
        if (Parent_Category_ID) {
            const [parentCategories] = await pool.execute('SELECT Category_ID FROM category WHERE Category_ID = ?', [Parent_Category_ID]);
            if (parentCategories.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Parent category not found'
                });
            }
        }
        // Generate category code with separate prefixes
        const isParent = !Parent_Category_ID;
        const categoryCode = await (0, idGenerator_1.generateCategoryId)(isParent ? 'parent' : 'sub');
        // Try to insert with Category_Code if column exists, otherwise just insert normally
        let result;
        // Normalize optional fields to avoid passing undefined to MySQL
        const descriptionValue = Description ?? null;
        const parentIdValue = Parent_Category_ID ?? null;
        try {
            // Try inserting with Category_Code
            [result] = await pool.execute(`INSERT INTO category (Category_Name, Description, Parent_Category_ID, Is_Active, Category_Code) 
         VALUES (?, ?, ?, 1, ?)`, [Category_Name, descriptionValue, parentIdValue, categoryCode]);
        }
        catch (error) {
            // If Category_Code column doesn't exist, insert without it
            if (error.code === 'ER_BAD_FIELD_ERROR') {
                [result] = await pool.execute(`INSERT INTO category (Category_Name, Description, Parent_Category_ID, Is_Active) 
           VALUES (?, ?, ?, 1)`, [Category_Name, descriptionValue, parentIdValue]);
            }
            else {
                throw error;
            }
        }
        const categoryId = result.insertId;
        const response = {
            success: true,
            message: 'Category created successfully',
            data: {
                Category_ID: categoryId,
                Category_Code: categoryCode
            }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Update category (Admin only)
router.put('/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Category_Name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Parent_Category_ID').optional().isInt(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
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
        // Check if category exists
        const [existingCategories] = await pool.execute('SELECT Category_ID, Parent_Category_ID FROM category WHERE Category_ID = ?', [id]);
        if (existingCategories.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }
        // Prevent circular reference (category cannot be its own parent)
        if (updateData.Parent_Category_ID && Number(updateData.Parent_Category_ID) === Number(id)) {
            return res.status(400).json({
                success: false,
                message: 'Category cannot be its own parent'
            });
        }
        // Check if category name is being changed and already exists
        if (updateData.Category_Name) {
            const parentId = updateData.Parent_Category_ID !== undefined
                ? updateData.Parent_Category_ID
                : null;
            const [nameCheck] = await pool.execute('SELECT Category_ID FROM category WHERE Category_Name = ? AND Category_ID != ? AND (Parent_Category_ID = ? OR (Parent_Category_ID IS NULL AND ? IS NULL))', [updateData.Category_Name, id, parentId, parentId]);
            if (nameCheck.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Category with this name already exists at this level'
                });
            }
        }
        // Verify parent category exists if provided
        if (updateData.Parent_Category_ID) {
            const [parentCategories] = await pool.execute('SELECT Category_ID FROM category WHERE Category_ID = ?', [updateData.Parent_Category_ID]);
            if (parentCategories.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Parent category not found'
                });
            }
        }
        // Remove undefined values
        const filteredData = Object.fromEntries(Object.entries(updateData).filter(([_, value]) => value !== undefined));
        // If level (parent vs sub) is changing or being set, update Category_Code accordingly (if column exists)
        try {
            if (updateData.Parent_Category_ID !== undefined) {
                const current = existingCategories[0];
                const newIsParent = !updateData.Parent_Category_ID;
                const oldIsParent = !current.Parent_Category_ID;
                if (newIsParent !== oldIsParent) {
                    const newCode = await (0, idGenerator_1.generateCategoryId)(newIsParent ? 'parent' : 'sub');
                    filteredData['Category_Code'] = newCode;
                }
            }
        }
        catch {
            // ignore code generation issues; proceed without changing code
        }
        if (Object.keys(filteredData).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }
        const setClause = Object.keys(filteredData).map(key => `${key} = ?`).join(', ');
        const values = Object.values(filteredData);
        values.push(id);
        try {
            await pool.execute(`UPDATE category SET ${setClause} WHERE Category_ID = ?`, values);
        }
        catch (error) {
            // Retry without Category_Code if column doesn't exist
            if (error.code === 'ER_BAD_FIELD_ERROR' && 'Category_Code' in filteredData) {
                delete filteredData['Category_Code'];
                const setClause2 = Object.keys(filteredData).map(key => `${key} = ?`).join(', ');
                const values2 = Object.values(filteredData);
                values2.push(id);
                if (setClause2.length) {
                    await pool.execute(`UPDATE category SET ${setClause2} WHERE Category_ID = ?`, values2);
                }
            }
            else {
                throw error;
            }
        }
        const response = {
            success: true,
            message: 'Category updated successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Delete category (Admin only - soft delete)
router.delete('/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        // Check if category exists
        const [existingCategories] = await pool.execute('SELECT Category_ID FROM category WHERE Category_ID = ?', [id]);
        if (existingCategories.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }
        // Check if category has products
        const [products] = await pool.execute('SELECT COUNT(*) as count FROM product WHERE Category_Id = ? AND Is_Active = 1', [id]);
        if (products[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete category with active products'
            });
        }
        // Check if category has subcategories
        const [subCategories] = await pool.execute('SELECT COUNT(*) as count FROM category WHERE Parent_Category_ID = ?', [id]);
        if (subCategories[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete category with subcategories. Please delete or move subcategories first.'
            });
        }
        // Soft delete by setting Is_Active to false
        const [result] = await pool.execute('UPDATE category SET Is_Active = 0 WHERE Category_ID = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }
        const response = {
            success: true,
            message: 'Category deleted successfully'
        };
        res.json(response);
    }
    catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
// ---------------------------
// Admin-only bulk seed endpoint
// Accepts payload: { categories: Array<{ name: string; description?: string; subcategories?: string[] }> }
// Creates parent categories (if not exist) and child subcategories under each.
router.post('/seed', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { categories } = req.body || {};
        if (!Array.isArray(categories) || categories.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Payload must include non-empty "categories" array with { name, subcategories[] }'
            });
        }
        const pool = (0, database_1.getConnection)();
        const results = [];
        for (const cat of categories) {
            const name = String(cat?.name || '').trim();
            if (!name)
                continue;
            const description = (cat?.description && String(cat.description)) || null;
            const subs = Array.isArray(cat?.subcategories) ? cat.subcategories : [];
            // Upsert parent by name where Parent_Category_ID IS NULL
            let parentId = null;
            const [existingParents] = await pool.execute('SELECT Category_ID FROM category WHERE Category_Name = ? AND Parent_Category_ID IS NULL', [name]);
            let parentCreated = false;
            if (existingParents.length > 0) {
                parentId = existingParents[0].Category_ID;
            }
            else {
                const [ins] = await pool.execute('INSERT INTO category (Category_Name, Description, Parent_Category_ID, Is_Active) VALUES (?, ?, NULL, 1)', [name, description]);
                parentId = ins.insertId;
                parentCreated = true;
            }
            const subResults = [];
            // Create subcategories
            for (const subNameRaw of subs) {
                const subName = String(subNameRaw || '').trim();
                if (!subName)
                    continue;
                const [existingSubs] = await pool.execute('SELECT Category_ID FROM category WHERE Category_Name = ? AND Parent_Category_ID = ?', [subName, parentId]);
                if (existingSubs.length > 0) {
                    subResults.push({ id: existingSubs[0].Category_ID, created: false });
                }
                else {
                    const [insSub] = await pool.execute('INSERT INTO category (Category_Name, Description, Parent_Category_ID, Is_Active) VALUES (?, ?, ?, 1)', [subName, null, parentId]);
                    subResults.push({ id: insSub.insertId, created: true });
                }
            }
            results.push({ parent: parentId, created: parentCreated, subcategories: subResults });
        }
        const response = {
            success: true,
            message: 'Categories seeded successfully',
            data: { results }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Seed categories error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// ---------------------------
// Split tables API
// Parent categories endpoints
router.get('/parents', [
    (0, express_validator_1.query)('include_inactive').optional().isBoolean()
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
        const { include_inactive } = req.query;
        const pool = (0, database_1.getConnection)();
        const params = [];
        let sql = `
      SELECT 
        p.*,
        (SELECT COUNT(*) FROM subcategory s WHERE s.Parent_Category_ID = p.Parent_Category_ID) AS SubCategory_Count,
        (
          SELECT COUNT(*) 
          FROM product pr 
          JOIN subcategory s2 ON pr.Category_Id = s2.Subcategory_ID 
          WHERE s2.Parent_Category_ID = p.Parent_Category_ID AND pr.Is_Active = 1
        ) AS Product_Count
      FROM parent_category p
      WHERE 1=1
    `;
        if (!include_inactive || include_inactive === 'false') {
            sql += ' AND p.Is_Active = 1';
        }
        sql += ' ORDER BY p.Parent_Category_Name ASC';
        const [rows] = await pool.execute(sql, params);
        const response = {
            success: true,
            message: 'Parent categories retrieved successfully',
            data: rows
        };
        res.json(response);
    }
    catch (error) {
        console.error('Get parent categories error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.post('/parents', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Parent_Category_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { Parent_Category_Name, Description } = req.body;
        const pool = (0, database_1.getConnection)();
        const [dup] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_Name = ?', [Parent_Category_Name]);
        if (dup.length > 0) {
            return res.status(400).json({ success: false, message: 'Parent category with this name already exists' });
        }
        const code = await (0, idGenerator_1.generateCategoryId)('parent');
        const [ins] = await pool.execute(`INSERT INTO parent_category (Parent_Category_Name, Description, Is_Active, Category_Code)
       VALUES (?, ?, 1, ?)`, [Parent_Category_Name, Description ?? null, code]);
        const response = {
            success: true,
            message: 'Parent category created successfully',
            data: { Parent_Category_ID: ins.insertId, Category_Code: code }
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Create parent category error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.put('/parents/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Parent_Category_Name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Parent category not found' });
        }
        const filtered = Object.fromEntries(Object.entries(req.body).filter(([_, v]) => v !== undefined));
        if (Object.keys(filtered).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update' });
        }
        const set = Object.keys(filtered).map(k => `${k} = ?`).join(', ');
        const vals = [...Object.values(filtered), id];
        await pool.execute(`UPDATE parent_category SET ${set} WHERE Parent_Category_ID = ?`, vals);
        res.json({ success: true, message: 'Parent category updated successfully' });
    }
    catch (error) {
        console.error('Update parent category error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.delete('/parents/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Parent category not found' });
        }
        const [subs] = await pool.execute('SELECT COUNT(*) as cnt FROM subcategory WHERE Parent_Category_ID = ?', [id]);
        if (subs[0].cnt > 0) {
            return res.status(400).json({ success: false, message: 'Cannot delete parent with existing subcategories' });
        }
        await pool.execute('UPDATE parent_category SET Is_Active = 0 WHERE Parent_Category_ID = ?', [id]);
        res.json({ success: true, message: 'Parent category deleted successfully' });
    }
    catch (error) {
        console.error('Delete parent category error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
// Subcategories endpoints
router.get('/subs', [
    (0, express_validator_1.query)('parent_id').optional().isInt(),
    (0, express_validator_1.query)('include_inactive').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { parent_id, include_inactive } = req.query;
        const params = [];
        let sql = `
      SELECT 
        s.*,
        p.Parent_Category_Name,
        (SELECT COUNT(*) 
           FROM product pr 
           WHERE pr.Is_Active = 1 
             AND (pr.Subcategory_ID = s.Subcategory_ID OR pr.Category_Id = s.Subcategory_ID)
        ) AS Product_Count
      FROM subcategory s
      LEFT JOIN parent_category p ON p.Parent_Category_ID = s.Parent_Category_ID
      WHERE 1=1
    `;
        if (parent_id) {
            sql += ' AND s.Parent_Category_ID = ?';
            params.push(parent_id);
        }
        if (!include_inactive || include_inactive === 'false') {
            sql += ' AND s.Is_Active = 1';
        }
        sql += ' ORDER BY p.Parent_Category_Name ASC, s.Subcategory_Name ASC';
        const pool = (0, database_1.getConnection)();
        const [rows] = await pool.execute(sql, params);
        res.json({ success: true, message: 'Subcategories retrieved successfully', data: rows });
    }
    catch (error) {
        console.error('Get subcategories error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.post('/subs', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Subcategory_Name').notEmpty().trim(),
    (0, express_validator_1.body)('Parent_Category_ID').isInt(),
    (0, express_validator_1.body)('Description').optional().isString(),
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { Subcategory_Name, Parent_Category_ID, Description } = req.body;
        const pool = (0, database_1.getConnection)();
        // Check parent exists
        const [pex] = await pool.execute('SELECT Parent_Category_ID FROM parent_category WHERE Parent_Category_ID = ?', [Parent_Category_ID]);
        if (pex.length === 0) {
            return res.status(400).json({ success: false, message: 'Parent category not found' });
        }
        // Check duplicate
        const [dup] = await pool.execute('SELECT Subcategory_ID FROM subcategory WHERE Subcategory_Name = ? AND Parent_Category_ID = ?', [Subcategory_Name, Parent_Category_ID]);
        if (dup.length > 0) {
            return res.status(400).json({ success: false, message: 'Subcategory with this name already exists under this parent' });
        }
        const code = await (0, idGenerator_1.generateCategoryId)('sub');
        const [ins] = await pool.execute(`INSERT INTO subcategory (Subcategory_Name, Description, Parent_Category_ID, Is_Active, Subcategory_Code)
       VALUES (?, ?, ?, 1, ?)`, [Subcategory_Name, Description ?? null, Parent_Category_ID, code]);
        res.status(201).json({ success: true, message: 'Subcategory created successfully', data: { Subcategory_ID: ins.insertId, Subcategory_Code: code } });
    }
    catch (error) {
        console.error('Create subcategory error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.put('/subs/:id', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.body)('Subcategory_Name').optional().notEmpty().trim(),
    (0, express_validator_1.body)('Parent_Category_ID').optional().isInt(),
    (0, express_validator_1.body)('Description').optional().isString(),
    (0, express_validator_1.body)('Is_Active').optional().isBoolean()
], async (req, res) => {
    try {
        const errors = (0, express_validator_1.validationResult)(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
        }
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Subcategory_ID FROM subcategory WHERE Subcategory_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Subcategory not found' });
        }
        const filtered = Object.fromEntries(Object.entries(req.body).filter(([_, v]) => v !== undefined));
        if (Object.keys(filtered).length === 0) {
            return res.status(400).json({ success: false, message: 'No valid fields to update' });
        }
        const set = Object.keys(filtered).map(k => `${k} = ?`).join(', ');
        const vals = [...Object.values(filtered), id];
        await pool.execute(`UPDATE subcategory SET ${set} WHERE Subcategory_ID = ?`, vals);
        res.json({ success: true, message: 'Subcategory updated successfully' });
    }
    catch (error) {
        console.error('Update subcategory error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
router.delete('/subs/:id', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const pool = (0, database_1.getConnection)();
        const [exists] = await pool.execute('SELECT Subcategory_ID FROM subcategory WHERE Subcategory_ID = ?', [id]);
        if (exists.length === 0) {
            return res.status(404).json({ success: false, message: 'Subcategory not found' });
        }
        const [prod] = await pool.execute('SELECT COUNT(*) as cnt FROM product WHERE Category_Id = ? AND Is_Active = 1', [id]);
        if (prod[0].cnt > 0) {
            return res.status(400).json({ success: false, message: 'Cannot delete subcategory with active products' });
        }
        await pool.execute('UPDATE subcategory SET Is_Active = 0 WHERE Subcategory_ID = ?', [id]);
        res.json({ success: true, message: 'Subcategory deleted successfully' });
    }
    catch (error) {
        console.error('Delete subcategory error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});
//# sourceMappingURL=categories.js.map