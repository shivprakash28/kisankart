import { Request, Response } from 'express';
import prisma from '../config/db';

export const checkHealth = async (req: Request, res: Response): Promise<void> => {
  try {
    // Run a lightweight database verification query
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: 'success',
      message: 'KisanKart REST API is healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: 'connected',
        server: 'online',
      },
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'error',
      message: 'Health check failed',
      error: error.message || 'Unknown database or server error',
      timestamp: new Date().toISOString(),
      services: {
        database: 'disconnected',
        server: 'online',
      },
    });
  }
};
