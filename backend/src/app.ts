import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import healthRoutes from './routes/health.routes';
import authRoutes from './routes/auth.routes';
import catalogRoutes from './routes/catalog.routes';
import shoppingRoutes from './routes/shopping.routes';
import adminRoutes from './routes/admin.routes';
import sellerRoutes from './routes/seller.routes';

const app = express();

// Configure middleware
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:8081',
      'http://localhost:8082',
      'http://localhost:8083',
      'http://localhost:5178',
      'https://kisankart-seller.onrender.com',
      'https://admin-portal-2w91.onrender.com',
    ];

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// Root & health check routes
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({ status: 'success', message: 'KisanKart REST API is running' });
});
app.use('/api', healthRoutes);
app.use('/api', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', shoppingRoutes);
app.use('/api', adminRoutes);
app.use('/api', sellerRoutes);

// Wildcard 404 Route handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handling Middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Server Error:', err);
  
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : undefined,
  });
});

export default app;
