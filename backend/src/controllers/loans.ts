import { Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { Loan, Customer } from '../models';
import { AppError } from '../middleware/errorHandler';
import { LoanCalculator } from '../services/loanCalculator';
import { ExcelExporter, PDFExporter } from '../utils/exporters';
import { emailService } from '../services/email';
import config from '../config';
import { logger } from '../utils/logger';

// Validation rules
export const createLoanValidation = [
  body('customerId')
    .isMongoId()
    .withMessage('Please provide a valid customer ID'),
  body('loanAmount')
    .isNumeric()
    .withMessage('Loan amount must be a number')
    .custom(value => value >= 100)
    .withMessage('Loan amount must be at least 100'),
  body('weeklyInterestRate')
    .isNumeric()
    .withMessage('Weekly interest rate must be a number')
    .custom(value => value >= 0.001 && value <= 0.1)
    .withMessage('Weekly interest rate must be between 0.1% and 10%'),
  body('termWeeks')
    .isInt({ min: 1, max: config.loan.maxTermWeeks })
    .withMessage(`Term weeks must be between 1 and ${config.loan.maxTermWeeks}`),
  body('purpose').optional().isString().withMessage('Purpose must be a string')
];

export const updateLoanValidation = [
  param('id').isMongoId().withMessage('Please provide a valid loan ID'),
  body('status')
    .optional()
    .isIn(['Pending', 'Approved', 'Active', 'Closed', 'Overdue'])
    .withMessage('Invalid status')
];

export const markMissedPaymentValidation = [
  param('id').isMongoId().withMessage('Please provide a valid loan ID'),
  body('period')
    .isInt({ min: 1 })
    .withMessage('Period must be a positive integer')
];

export const makePaymentValidation = [
  param('id').isMongoId().withMessage('Please provide a valid loan ID'),
  body('amount')
    .isNumeric()
    .withMessage('Amount must be a number')
    .custom(value => value > 0)
    .withMessage('Amount must be greater than 0'),
  body('type')
    .optional()
    .isIn(['regular', 'lump_sum'])
    .withMessage('Type must be either "regular" or "lump_sum"'),
  body('notes').optional().isString().withMessage('Notes must be a string')
];

// Create a new loan
export const createLoan = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { customerId, loanAmount, weeklyInterestRate, termWeeks, purpose } = req.body;

    // Check if customer exists
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return next(new AppError('No customer found with that ID', 404));
    }

    // Calculate fixed installment
    const fixedInstallment = LoanCalculator.calculateInstallment(
      loanAmount,
      weeklyInterestRate,
      termWeeks
    );

    // Create loan
    const loan = await Loan.create({
      customerId,
      loanAmount,
      weeklyInterestRate,
      termWeeks,
      purpose,
      fixedInstallment,
      status: 'Pending'
    });

    // Add loan to customer's loans array
    customer.loans.push(loan._id);
    await customer.save();

    // Add audit trail entry
    req.admin.addAuditTrail(
      'loan_created',
      `Loan created for customer ${customer.name} (${customer.email})`,
      '',
      JSON.stringify(loan)
    );
    await req.admin.save();

    // Send notification email to admin
    await emailService.sendLoanApplicationNotification(
      config.reporting.weeklyReportEmail,
      customer.name,
      loanAmount,
      loan._id.toString()
    );

    // Send response
    res.status(201).json({
      status: 'success',
      data: {
        loan
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all loans
export const getAllLoans = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Build query
    const query: any = {};

    // Filter by status
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by customer
    if (req.query.customerId) {
      query.customerId = req.query.customerId;
    }

    // Get loans
    const loans = await Loan.find(query).populate('customerId', 'name email');

    // Send response
    res.status(200).json({
      status: 'success',
      results: loans.length,
      data: {
        loans
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get loan by ID
export const getLoanById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    // Get loan
    const loan = await Loan.findById(id).populate('customerId', 'name email');
    if (!loan) {
      return next(new AppError('No loan found with that ID', 404));
    }

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        loan
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update loan
export const updateLoan = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Get loan
    const loan = await Loan.findById(id);
    if (!loan) {
      return next(new AppError('No loan found with that ID', 404));
    }

    // Update status
    if (status) {
      loan.status = status;
    }

    // Save loan
    await loan.save();

    // Add audit trail entry
    req.admin.addAuditTrail(
      'loan_updated',
      `Loan ${id} updated`,
      JSON.stringify({ status: loan.status }),
      JSON.stringify({ status })
    );
    await req.admin.save();

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        loan
      }
    });
  } catch (error) {
    next(error);
  }
};

// Mark missed payment
export const markMissedPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { period } = req.body;

    // Get loan
    const loan = await Loan.findById(id);
    if (!loan) {
      return next(new AppError('No loan found with that ID', 404));
    }

    // Mark missed payment
    loan.markMissedPayment(period);

    // Save loan
    await loan.save();

    // Add audit trail entry
    req.admin.addAuditTrail(
      'missed_payment_marked',
      `Missed payment marked for loan ${id}, period ${period}`,
      '',
      JSON.stringify({ period })
    );
    await req.admin.save();

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        loan
      }
    });
  } catch (error) {
    next(error);
  }
};

// Make payment
export const makePayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { amount, type = 'regular', notes } = req.body;

    // Get loan
    const loan = await Loan.findById(id);
    if (!loan) {
      return next(new AppError('No loan found with that ID', 404));
    }

    // Make payment
    loan.makePayment(amount, type, notes);

    // Save loan
    await loan.save();

    // Add audit trail entry
    if (req.admin) {
      req.admin.addAuditTrail(
        'payment_made',
        `Payment made for loan ${id}`,
        '',
        JSON.stringify({ amount, type, notes })
      );
      await req.admin.save();
    } else if (req.customer) {
      req.customer.addAuditTrail(
        'payment_made',
        `Payment made for loan ${id}`,
        JSON.stringify({ amount, type, notes })
      );
      await req.customer.save();
    }

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        loan
      }
    });
  } catch (error) {
    next(error);
  }
};

// Export loan schedule to Excel
export const exportLoanScheduleToExcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { includeCustomerInfo, includePayments, includeMissedPayments } = req.query;

    // Export loan schedule
    const buffer = await ExcelExporter.exportLoanSchedule(id, {
      includeCustomerInfo: includeCustomerInfo === 'true',
      includePayments: includePayments === 'true',
      includeMissedPayments: includeMissedPayments === 'true'
    });

    // Set headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=loan-schedule-${id}.xlsx`);

    // Send response
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
};

// Export loan schedule to PDF
export const exportLoanScheduleToPDF = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { includeCustomerInfo, includePayments, includeMissedPayments } = req.query;

    // Export loan schedule
    const buffer = await PDFExporter.exportLoanSchedule(id, {
      includeCustomerInfo: includeCustomerInfo === 'true',
      includePayments: includePayments === 'true',
      includeMissedPayments: includeMissedPayments === 'true'
    });

    // Set headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=loan-schedule-${id}.pdf`);

    // Send response
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
};

