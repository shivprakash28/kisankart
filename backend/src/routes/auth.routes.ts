import { Router } from 'express';
import { register, login, me } from '../controllers/auth.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Public auth endpoints
router.post('/auth/register', register);
router.post('/auth/login', login);

// Protected auth profile
router.get('/auth/me', authenticate, me);

// Temporary RBAC Verification Endpoints
router.get('/farmer/dashboard', authenticate, authorize(Role.FARMER), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome to the Farmer protected area!',
    user: req.user,
  });
});

export default router;
