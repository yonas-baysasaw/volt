import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as AuthController from '../controllers/auth.controller';

const router = Router();

// Tighter limiter on auth endpoints to slow down brute-force / OTP abuse
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true });
const otpLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 5, standardHeaders: true });

router.post('/register/customer', authLimiter, AuthController.registerCustomer);
router.post('/register/mechanic', authLimiter, AuthController.registerMechanic);
router.post('/verify-otp', otpLimiter, AuthController.verifyOtp);
router.post('/login', authLimiter, AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);

export default router;
