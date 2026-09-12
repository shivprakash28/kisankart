import { Router } from 'express';
import { register, login, me, verifyOtp, resendOtp, deactivateAccount, deleteAccount, forgotPassword, resetPassword } from '../controllers/auth.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Public auth endpoints
router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/verify-otp', verifyOtp);
router.post('/auth/resend-otp', resendOtp);
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);

// Protected auth profile & account settings
router.get('/auth/me', authenticate, me);
router.post('/auth/deactivate', authenticate, deactivateAccount);
router.post('/auth/delete', authenticate, deleteAccount);

// Temporary RBAC Verification Endpoints
router.get('/farmer/dashboard', authenticate, authorize(Role.FARMER), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome to the Farmer protected area!',
    user: req.user,
  });
});

export default router;
