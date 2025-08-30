import express from 'express';
import {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  applyForLoan,
  getCustomerLoans,
  getCustomerLoanById,
  createCustomerValidation,
  applyForLoanValidation
} from '../controllers/customers';
import { validate } from '../middleware/validation';
import { protectAdmin, protectCustomer } from '../middleware/auth';

const router = express.Router();

// Admin routes
router.use('/admin', protectAdmin);
router.post('/admin', validate(createCustomerValidation), createCustomer);
router.get('/admin', getAllCustomers);
router.get('/admin/:id', getCustomerById);
router.patch('/admin/:id', updateCustomer);

// Customer routes
router.use('/me', protectCustomer);
router.post('/me/apply-for-loan', validate(applyForLoanValidation), applyForLoan);
router.get('/me/loans', getCustomerLoans);
router.get('/me/loans/:id', getCustomerLoanById);

export default router;

