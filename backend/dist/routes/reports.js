"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_validator_1 = require("express-validator");
const database_1 = require("../utils/database");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Sales report
router.get('/sales', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.query)('start_date').optional().isISO8601(),
    (0, express_validator_1.query)('end_date').optional().isISO8601(),
    (0, express_validator_1.query)('group_by').optional().isIn(['day', 'week', 'month', 'year'])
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
        const { start_date, end_date, group_by = 'day' } = req.query;
        const pool = (0, database_1.getConnection)();
        let dateFilter = '';
        const params = [];
        if (start_date && end_date) {
            dateFilter = 'WHERE o.order_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        else if (start_date) {
            dateFilter = 'WHERE o.order_date >= ?';
            params.push(start_date);
        }
        else if (end_date) {
            dateFilter = 'WHERE o.order_date <= ?';
            params.push(end_date);
        }
        let groupByClause = '';
        switch (group_by) {
            case 'day':
                groupByClause = 'DATE(o.order_date)';
                break;
            case 'week':
                groupByClause = 'YEARWEEK(o.order_date)';
                break;
            case 'month':
                groupByClause = 'DATE_FORMAT(o.order_date, "%Y-%m")';
                break;
            case 'year':
                groupByClause = 'YEAR(o.order_date)';
                break;
        }
        const [salesData] = await pool.execute(`SELECT 
         ${groupByClause} as period,
         COUNT(*) as total_orders,
         SUM(total_amount) as total_revenue,
         AVG(total_amount) as avg_order_value,
         COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_orders,
         COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
       FROM orders o
       ${dateFilter}
       GROUP BY ${groupByClause}
       ORDER BY period DESC`, params);
        // Get top selling products
        const [topProducts] = await pool.execute(`SELECT 
         p.name, p.sku, p.price,
         SUM(oi.quantity) as total_quantity,
         SUM(oi.total_price) as total_revenue
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       JOIN orders o ON oi.order_id = o.id
       ${dateFilter.replace('o.order_date', 'o.order_date')}
       GROUP BY p.id, p.name, p.sku, p.price
       ORDER BY total_quantity DESC
       LIMIT 10`, params);
        const response = {
            success: true,
            message: 'Sales report generated successfully',
            data: {
                sales_summary: salesData,
                top_products: topProducts
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Sales report error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Inventory report
router.get('/inventory', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        // Get inventory summary by category
        const [categorySummary] = await pool.execute(`SELECT 
         c.name as category_name,
         COUNT(p.id) as product_count,
         SUM(p.stock_quantity) as total_quantity,
         SUM(p.stock_quantity * p.cost_price) as total_cost_value,
         SUM(p.stock_quantity * p.price) as total_retail_value
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = 1
       GROUP BY c.id, c.name
       ORDER BY total_retail_value DESC`);
        // Get low stock products
        const [lowStockProducts] = await pool.execute(`SELECT 
         p.name, p.sku, p.stock_quantity, p.min_stock_level, p.price,
         c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.stock_quantity <= p.min_stock_level AND p.is_active = 1
       ORDER BY p.stock_quantity ASC`);
        // Get inventory movement summary
        const [movementSummary] = await pool.execute(`SELECT 
         transaction_type,
         COUNT(*) as transaction_count,
         SUM(quantity) as total_quantity
       FROM inventory_transactions
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY transaction_type`);
        const response = {
            success: true,
            message: 'Inventory report generated successfully',
            data: {
                category_summary: categorySummary,
                low_stock_products: lowStockProducts,
                movement_summary: movementSummary
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Inventory report error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Repair report
router.get('/repairs', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.query)('start_date').optional().isISO8601(),
    (0, express_validator_1.query)('end_date').optional().isISO8601()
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
        const { start_date, end_date } = req.query;
        const pool = (0, database_1.getConnection)();
        let dateFilter = '';
        const params = [];
        if (start_date && end_date) {
            dateFilter = 'WHERE ra.appointment_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        else if (start_date) {
            dateFilter = 'WHERE ra.appointment_date >= ?';
            params.push(start_date);
        }
        else if (end_date) {
            dateFilter = 'WHERE ra.appointment_date <= ?';
            params.push(end_date);
        }
        // Get repair summary
        const [repairSummary] = await pool.execute(`SELECT 
         COUNT(*) as total_repairs,
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_repairs,
         COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_repairs,
         COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_repairs,
         AVG(CASE WHEN status = 'completed' THEN actual_cost END) as avg_repair_cost,
         SUM(CASE WHEN status = 'completed' THEN actual_cost END) as total_revenue
       FROM repair_appointments ra
       ${dateFilter}`, params);
        // Get repairs by device type
        const [deviceTypeSummary] = await pool.execute(`SELECT 
         device_type,
         COUNT(*) as repair_count,
         AVG(actual_cost) as avg_cost,
         SUM(actual_cost) as total_revenue
       FROM repair_appointments ra
       ${dateFilter}
       AND device_type IS NOT NULL
       GROUP BY device_type
       ORDER BY repair_count DESC`, params);
        // Get technician performance
        const [technicianPerformance] = await pool.execute(`SELECT 
         e.first_name, e.last_name,
         COUNT(ra.id) as total_repairs,
         COUNT(CASE WHEN ra.status = 'completed' THEN 1 END) as completed_repairs,
         AVG(CASE WHEN ra.status = 'completed' THEN actual_cost END) as avg_repair_cost,
         SUM(CASE WHEN ra.status = 'completed' THEN actual_cost END) as total_revenue
       FROM repair_appointments ra
       JOIN employees e ON ra.technician_id = e.id
       ${dateFilter}
       GROUP BY e.id, e.first_name, e.last_name
       ORDER BY completed_repairs DESC`, params);
        const response = {
            success: true,
            message: 'Repair report generated successfully',
            data: {
                repair_summary: repairSummary[0],
                device_type_summary: deviceTypeSummary,
                technician_performance: technicianPerformance
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Repair report error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Customer report
router.get('/customers', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        // Get customer summary
        const [customerSummary] = await pool.execute(`SELECT 
         COUNT(*) as total_customers,
         COUNT(CASE WHEN u.is_active = 1 THEN 1 END) as active_customers,
         COUNT(CASE WHEN u.is_active = 0 THEN 1 END) as inactive_customers
       FROM customers c
       JOIN users u ON c.user_id = u.id`);
        // Get top customers by order value
        const [topCustomers] = await pool.execute(`SELECT 
         c.first_name, c.last_name, u.email,
         COUNT(o.id) as total_orders,
         SUM(o.total_amount) as total_spent,
         AVG(o.total_amount) as avg_order_value,
         MAX(o.order_date) as last_order_date
       FROM customers c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN orders o ON c.id = o.customer_id
       GROUP BY c.id, c.first_name, c.last_name, u.email
       HAVING total_orders > 0
       ORDER BY total_spent DESC
       LIMIT 10`);
        // Get customer acquisition by month
        const [customerAcquisition] = await pool.execute(`SELECT 
         DATE_FORMAT(u.created_at, '%Y-%m') as month,
         COUNT(*) as new_customers
       FROM users u
       JOIN customers c ON u.id = c.user_id
       WHERE u.created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
       GROUP BY DATE_FORMAT(u.created_at, '%Y-%m')
       ORDER BY month DESC`);
        const response = {
            success: true,
            message: 'Customer report generated successfully',
            data: {
                customer_summary: customerSummary[0],
                top_customers: topCustomers,
                customer_acquisition: customerAcquisition
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Customer report error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Financial report
router.get('/financial', auth_1.authenticateToken, auth_1.requireAdmin, [
    (0, express_validator_1.query)('start_date').optional().isISO8601(),
    (0, express_validator_1.query)('end_date').optional().isISO8601()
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
        const { start_date, end_date } = req.query;
        const pool = (0, database_1.getConnection)();
        let dateFilter = '';
        const params = [];
        if (start_date && end_date) {
            dateFilter = 'WHERE o.order_date BETWEEN ? AND ?';
            params.push(start_date, end_date);
        }
        else if (start_date) {
            dateFilter = 'WHERE o.order_date >= ?';
            params.push(start_date);
        }
        else if (end_date) {
            dateFilter = 'WHERE o.order_date <= ?';
            params.push(end_date);
        }
        // Get revenue summary
        const [revenueSummary] = await pool.execute(`SELECT 
         SUM(CASE WHEN o.status = 'delivered' THEN o.total_amount ELSE 0 END) as total_revenue,
         SUM(CASE WHEN o.status = 'delivered' THEN oi.quantity * p.cost_price ELSE 0 END) as total_cost,
         COUNT(CASE WHEN o.status = 'delivered' THEN 1 END) as completed_orders,
         AVG(CASE WHEN o.status = 'delivered' THEN o.total_amount END) as avg_order_value
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       LEFT JOIN products p ON oi.product_id = p.id
       ${dateFilter}`, params);
        // Get repair revenue
        const [repairRevenue] = await pool.execute(`SELECT 
         SUM(CASE WHEN ra.status = 'completed' THEN ra.actual_cost ELSE 0 END) as total_repair_revenue,
         COUNT(CASE WHEN ra.status = 'completed' THEN 1 END) as completed_repairs,
         AVG(CASE WHEN ra.status = 'completed' THEN ra.actual_cost END) as avg_repair_cost
       FROM repair_appointments ra
       ${dateFilter.replace('o.order_date', 'ra.appointment_date')}`, params);
        const revenue = revenueSummary[0];
        const repair = repairRevenue[0];
        const totalRevenue = (revenue.total_revenue || 0) + (repair.total_repair_revenue || 0);
        const totalCost = revenue.total_cost || 0;
        const grossProfit = totalRevenue - totalCost;
        const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
        const response = {
            success: true,
            message: 'Financial report generated successfully',
            data: {
                revenue_summary: {
                    ...revenue,
                    total_repair_revenue: repair.total_repair_revenue,
                    total_revenue: totalRevenue,
                    total_cost: totalCost,
                    gross_profit: grossProfit,
                    profit_margin: profitMargin
                },
                repair_summary: repair
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Financial report error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
// Dashboard summary
router.get('/dashboard', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const pool = (0, database_1.getConnection)();
        // Get today's stats
        const [todayStats] = await pool.execute(`SELECT 
         (SELECT COUNT(*) FROM orders WHERE DATE(order_date) = CURDATE()) as today_orders,
         (SELECT SUM(total_amount) FROM orders WHERE DATE(order_date) = CURDATE() AND status = 'delivered') as today_revenue,
         (SELECT COUNT(*) FROM repair_appointments WHERE DATE(appointment_date) = CURDATE()) as today_repairs,
         (SELECT COUNT(*) FROM customers WHERE DATE(created_at) = CURDATE()) as today_customers`);
        // Get this month's stats
        const [monthStats] = await pool.execute(`SELECT 
         (SELECT COUNT(*) FROM orders WHERE MONTH(order_date) = MONTH(CURDATE()) AND YEAR(order_date) = YEAR(CURDATE())) as month_orders,
         (SELECT SUM(total_amount) FROM orders WHERE MONTH(order_date) = MONTH(CURDATE()) AND YEAR(order_date) = YEAR(CURDATE()) AND status = 'delivered') as month_revenue,
         (SELECT COUNT(*) FROM repair_appointments WHERE MONTH(appointment_date) = MONTH(CURDATE()) AND YEAR(appointment_date) = YEAR(CURDATE())) as month_repairs,
         (SELECT COUNT(*) FROM customers WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())) as month_customers`);
        // Get low stock count
        const [lowStockCount] = await pool.execute('SELECT COUNT(*) as low_stock_count FROM products WHERE stock_quantity <= min_stock_level AND is_active = 1');
        // Get pending orders count
        const [pendingOrdersCount] = await pool.execute('SELECT COUNT(*) as pending_orders FROM orders WHERE status IN ("pending", "confirmed", "processing")');
        // Get pending repairs count
        const [pendingRepairsCount] = await pool.execute('SELECT COUNT(*) as pending_repairs FROM repair_appointments WHERE status IN ("scheduled", "in_progress")');
        const response = {
            success: true,
            message: 'Dashboard summary retrieved successfully',
            data: {
                today: todayStats[0],
                this_month: monthStats[0],
                alerts: {
                    low_stock: lowStockCount[0].low_stock_count,
                    pending_orders: pendingOrdersCount[0].pending_orders,
                    pending_repairs: pendingRepairsCount[0].pending_repairs
                }
            }
        };
        res.json(response);
    }
    catch (error) {
        console.error('Dashboard summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});
exports.default = router;
//# sourceMappingURL=reports.js.map