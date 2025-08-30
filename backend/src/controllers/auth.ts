import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { Admin, Customer, OneTimeToken } from '../models';
import { AppError } from '../middleware/errorHandler';
import { emailService } from '../services/email';
import { logger } from '../utils/logger';

// Validation rules
export const loginValidation = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
];

export const requestLoginLinkValidation = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail()
];

// Admin login
export const adminLogin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, password } = req.body;

    // Check if admin exists
    const admin = await Admin.findOne({ email }).select('+password');
    if (!admin) {
      return next(new AppError('Invalid email or password', 401));
    }

    // Check if password is correct
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password', 401));
    }

    // Create session
    req.session.adminId = admin._id;

    // Add audit trail entry
    admin.addAuditTrail('login', `Admin logged in from ${req.ip}`);
    await admin.save();

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Admin logout
export const adminLogout = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Destroy session
    req.session.destroy(err => {
      if (err) {
        return next(new AppError('Error logging out', 500));
      }

      // Clear cookie
      res.clearCookie('connect.sid');

      // Send response
      res.status(200).json({
        status: 'success',
        message: 'Logged out successfully'
      });
    });
  } catch (error) {
    next(error);
  }
};

// Request customer login link
export const requestLoginLink = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email } = req.body;

    // Check if customer exists
    const customer = await Customer.findOne({ email });
    if (!customer) {
      return next(new AppError('No customer found with that email', 404));
    }

    // Generate one-time token
    const token = await OneTimeToken.createToken(customer._id);

    // Send login link via email
    await emailService.sendLoginLink(customer.email, customer.name, token);

    // Add audit trail entry
    customer.addAuditTrail(
      'login_link_requested',
      `Login link requested from ${req.ip}`
    );
    await customer.save();

    // Send response
    res.status(200).json({
      status: 'success',
      message: 'Login link sent successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Verify customer login link
export const verifyLoginLink = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { token, email } = req.query;

    if (!token || !email || typeof token !== 'string' || typeof email !== 'string') {
      return next(new AppError('Invalid token or email', 400));
    }

    // Check if customer exists
    const customer = await Customer.findOne({ email });
    if (!customer) {
      return next(new AppError('No customer found with that email', 404));
    }

    // Verify token
    const isValid = await OneTimeToken.verifyToken(customer._id, token);
    if (!isValid) {
      return next(new AppError('Invalid or expired token', 401));
    }

    // Create session
    req.session.customerId = customer._id;

    // Add audit trail entry
    customer.addAuditTrail(
      'login',
      `Customer logged in from ${req.ip} using one-time link`
    );
    await customer.save();

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        customer: {
          id: customer._id,
          name: customer.name,
          email: customer.email
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get current admin
export const getCurrentAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        admin: {
          id: req.admin._id,
          name: req.admin.name,
          email: req.admin.email,
          role: req.admin.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get current customer
export const getCurrentCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        customer: {
          id: req.customer._id,
          name: req.customer.name,
          email: req.customer.email
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

