import { Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { Customer, Loan } from '../models';
import { AppError } from '../middleware/errorHandler';
import { LoanCalculator } from '../services/loanCalculator';
import { emailService } from '../services/email';
import config from '../config';
import { logger } from '../utils/logger';

// Validation rules
export const createCustomerValidation = [
  body('name').isString().withMessage('Name must be a string'),
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('phone').isString().withMessage('Phone must be a string')
];

export const applyForLoanValidation = [
  body('loanAmount')
    .isNumeric()
    .withMessage('Loan amount must be a number')
    .custom(value => value >= 100)
    .withMessage('Loan amount must be at least 100'),
  body('termWeeks')
    .isInt({ min: 1, max: config.loan.maxTermWeeks })
    .withMessage(`Term weeks must be between 1 and ${config.loan.maxTermWeeks}`),
  body('purpose').optional().isString().withMessage('Purpose must be a string')
];

// Create a new customer
export const createCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, email, phone } = req.body;

    // Check if customer already exists
    const existingCustomer = await Customer.findOne({ email });
    if (existingCustomer) {
      return next(new AppError('Customer with that email already exists', 400));
    }

    // Create customer
    const customer = await Customer.create({
      name,
      email,
      phone
    });

    // Add audit trail entry
    req.admin.addAuditTrail(
      'customer_created',
      `Customer ${name} (${email}) created`,
      '',
      JSON.stringify(customer)
    );
    await req.admin.save();

    // Send response
    res.status(201).json({
      status: 'success',
      data: {
        customer
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all customers
export const getAllCustomers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Build query
    const query: any = {};

    // Filter by email
    if (req.query.email) {
      query.email = { $regex: req.query.email, $options: 'i' };
    }

    // Filter by name
    if (req.query.name) {
      query.name = { $regex: req.query.name, $options: 'i' };
    }

    // Get customers
    const customers = await Customer.find(query);

    // Send response
    res.status(200).json({
      status: 'success',
      results: customers.length,
      data: {
        customers
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get customer by ID
export const getCustomerById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    // Get customer
    const customer = await Customer.findById(id);
    if (!customer) {
      return next(new AppError('No customer found with that ID', 404));
    }

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        customer
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update customer
export const updateCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { name, phone } = req.body;

    // Get customer
    const customer = await Customer.findById(id);
    if (!customer) {
      return next(new AppError('No customer found with that ID', 404));
    }

    // Update customer
    if (name) customer.name = name;
    if (phone) customer.phone = phone;

    // Save customer
    await customer.save();

    // Add audit trail entry
    req.admin.addAuditTrail(
      'customer_updated',
      `Customer ${customer.name} (${customer.email}) updated`,
      JSON.stringify({ name: customer.name, phone: customer.phone }),
      JSON.stringify({ name, phone })
    );
    await req.admin.save();

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        customer
      }
    });
  } catch (error) {
    next(error);
  }
};

// Apply for a loan
export const applyForLoan = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { loanAmount, termWeeks, purpose } = req.body;
    const customerId = req.customer._id;

    // Calculate weekly interest rate (default to 2% per week)
    const weeklyInterestRate = 0.02;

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
    req.customer.loans.push(loan._id);
    await req.customer.save();

    // Add audit trail entry
    req.customer.addAuditTrail(
      'loan_applied',
      `Applied for loan of ${config.loan.currency} ${loanAmount} for ${termWeeks} weeks`,
      '',
      JSON.stringify(loan)
    );
    await req.customer.save();

    // Send notification email to admin
    await emailService.sendLoanApplicationNotification(
      config.reporting.weeklyReportEmail,
      req.customer.name,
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

// Get customer loans
export const getCustomerLoans = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const customerId = req.customer._id;

    // Get loans
    const loans = await Loan.find({ customerId });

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

// Get customer loan by ID
export const getCustomerLoanById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const customerId = req.customer._id;

    // Get loan
    const loan = await Loan.findOne({ _id: id, customerId });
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

