import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './utils/database';
import authRoutes from './routes/auth';
import erdApiRoutes from './routes/erd-api';
import customerRoutes from './routes/customers';
import employeeRoutes from './routes/employees';
import inventoryRoutes from './routes/inventory';
import reportRoutes from './routes/reports';
import productRoutes from './routes/products';
import productErdRoutes from './routes/products-erd';
import adminRoutes from './routes/admins';
import technicianRoutes from './routes/technicians';
import categoryRoutes from './routes/categories';
import orderRoutes from './routes/orders';
import orderDetailsRoutes from './routes/orderdetails';
import repairOrderRoutes from './routes/repairorders';
import repairItemRoutes from './routes/repairitems';

// Load environment variables
dotenv.config();

const app = express();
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

app.use(cors({
  // In development, reflect the request origin to avoid dev port mismatches
  origin: process.env.NODE_ENV === 'development' ? true : configuredOrigins,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/erd', erdApiRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/products', productRoutes);
app.use('/api/products-erd', productErdRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/technicians', technicianRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/order-details', orderDetailsRoutes);
app.use('/api/repair-orders', repairOrderRoutes);
app.use('/api/repair-items', repairItemRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Computer Shop Management API is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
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
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();


