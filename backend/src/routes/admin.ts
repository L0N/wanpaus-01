import express from 'express';
import {
  createAdmin,
  getAllAdmins,
  getAdminById,
  updateAdmin,
  deleteAdmin,
  getAdminAuditTrail,
  generateWeeklyReport,
  getDashboardStats,
  createAdminValidation,
  updateAdminValidation
} from '../controllers/admin';
import { validate } from '../middleware/validation';
import { protectAdmin, restrictTo } from '../middleware/auth';

const router = express.Router();

// Protect all routes
router.use(protectAdmin);

// Admin management routes (restricted to superadmin)
router.post('/', restrictTo('superadmin'), validate(createAdminValidation), createAdmin);
router.get('/', restrictTo('superadmin'), getAllAdmins);
router.get('/:id', restrictTo('superadmin'), getAdminById);
router.patch('/:id', restrictTo('superadmin'), validate(updateAdminValidation), updateAdmin);
router.delete('/:id', restrictTo('superadmin'), deleteAdmin);
router.get('/:id/audit-trail', restrictTo('superadmin'), getAdminAuditTrail);

// Report routes
router.post('/reports/weekly', generateWeeklyReport);

// Dashboard routes
router.get('/dashboard/stats', getDashboardStats);

export default router;

