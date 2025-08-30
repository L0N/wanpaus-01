import express from 'express';
import {
  adminLogin,
  adminLogout,
  requestLoginLink,
  verifyLoginLink,
  getCurrentAdmin,
  getCurrentCustomer,
  loginValidation,
  requestLoginLinkValidation
} from '../controllers/auth';
import { validate } from '../middleware/validation';
import { protectAdmin, protectCustomer } from '../middleware/auth';
import { loginLimiter, oneTimeLinkLimiter } from '../middleware/rateLimit';

const router = express.Router();

// Admin routes
router.post('/admin/login', loginLimiter, validate(loginValidation), adminLogin);
router.post('/admin/logout', protectAdmin, adminLogout);
router.get('/admin/me', protectAdmin, getCurrentAdmin);

// Customer routes
router.post(
  '/customer/request-login-link',
  oneTimeLinkLimiter,
  validate(requestLoginLinkValidation),
  requestLoginLink
);
router.get('/customer/verify-login-link', verifyLoginLink);
router.get('/customer/me', protectCustomer, getCurrentCustomer);

export default router;

