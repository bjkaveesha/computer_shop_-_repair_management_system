"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const database_1 = require("./utils/database");
const auth_1 = __importDefault(require("./routes/auth"));
const erd_api_1 = __importDefault(require("./routes/erd-api"));
const customers_1 = __importDefault(require("./routes/customers"));
const employees_1 = __importDefault(require("./routes/employees"));
const inventory_1 = __importDefault(require("./routes/inventory"));
const reports_1 = __importDefault(require("./routes/reports"));
const products_1 = __importDefault(require("./routes/products"));
const products_erd_1 = __importDefault(require("./routes/products-erd"));
const admins_1 = __importDefault(require("./routes/admins"));
const technicians_1 = __importDefault(require("./routes/technicians"));
const categories_1 = __importDefault(require("./routes/categories"));
const orders_1 = __importDefault(require("./routes/orders"));
const orderdetails_1 = __importDefault(require("./routes/orderdetails"));
const repairorders_1 = __importDefault(require("./routes/repairorders"));
const repairitems_1 = __importDefault(require("./routes/repairitems"));
// Load environment variables
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Middleware
const defaultOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:5173',
    'http://127.0.0.1:3000'
];
const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
    : defaultOrigins;
app.use((0, cors_1.default)({
    // In development, reflect the request origin to avoid dev port mismatches
    origin: process.env.NODE_ENV === 'development' ? true : configuredOrigins,
    credentials: true
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// Routes
app.use('/api/auth', auth_1.default);
app.use('/api/erd', erd_api_1.default);
app.use('/api/customers', customers_1.default);
app.use('/api/employees', employees_1.default);
app.use('/api/inventory', inventory_1.default);
app.use('/api/reports', reports_1.default);
app.use('/api/products', products_1.default);
app.use('/api/products-erd', products_erd_1.default);
app.use('/api/admins', admins_1.default);
app.use('/api/technicians', technicians_1.default);
app.use('/api/categories', categories_1.default);
app.use('/api/orders', orders_1.default);
app.use('/api/order-details', orderdetails_1.default);
app.use('/api/repair-orders', repairorders_1.default);
app.use('/api/repair-items', repairitems_1.default);
// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Computer Shop Management API is running',
        timestamp: new Date().toISOString()
    });
});
// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});
// Start server
const startServer = async () => {
    try {
        await (0, database_1.connectDB)();
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
        });
    }
    catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};
startServer();
//# sourceMappingURL=index.js.map