import express from 'express';
import {
  createLoan,
  getAllLoans,
  getLoanById,
  updateLoan,
  markMissedPayment,
  makePayment,
  exportLoanScheduleToExcel,
  exportLoanScheduleToPDF,
  createLoanValidation,
  updateLoanValidation,
  markMissedPaymentValidation,
  makePaymentValidation
} from '../controllers/loans';
import { validate } from '../middleware/validation';
import { protectAdmin, protectCustomer } from '../middleware/auth';

const router = express.Router();

// Admin routes
router.use('/admin', protectAdmin);
router.post('/admin', validate(createLoanValidation), createLoan);
router.get('/admin', getAllLoans);
router.get('/admin/:id', getLoanById);
router.patch('/admin/:id', validate(updateLoanValidation), updateLoan);
router.post('/admin/:id/missed-payment', validate(markMissedPaymentValidation), markMissedPayment);
router.post('/admin/:id/payment', validate(makePaymentValidation), makePayment);
router.get('/admin/:id/export/excel', exportLoanScheduleToExcel);
router.get('/admin/:id/export/pdf', exportLoanScheduleToPDF);

// Customer routes
router.use('/customer', protectCustomer);
router.get('/customer', getAllLoans);
router.get('/customer/:id', getLoanById);
router.post('/customer/:id/payment', validate(makePaymentValidation), makePayment);
router.get('/customer/:id/export/excel', exportLoanScheduleToExcel);
router.get('/customer/:id/export/pdf', exportLoanScheduleToPDF);

export default router;

