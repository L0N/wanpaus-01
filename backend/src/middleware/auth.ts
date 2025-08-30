import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';
import { Admin, Customer } from '../models';

// Extend Express Request interface to include user properties
declare global {
  namespace Express {
    interface Request {
      admin?: any;
      customer?: any;
    }
  }
}

// Middleware to protect admin routes
export const protectAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Check if admin is logged in via session
    if (!req.session.adminId) {
      return next(new AppError('You are not logged in. Please log in to access.', 401));
    }

    // Get admin from database
    const admin = await Admin.findById(req.session.adminId);

    // Check if admin still exists
    if (!admin) {
      return next(
        new AppError('The admin belonging to this session no longer exists.', 401)
      );
    }

    // Add admin to request object
    req.admin = admin;
    next();
  } catch (error) {
    next(error);
  }
};

// Middleware to protect customer routes
export const protectCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Check if customer is logged in via session
    if (!req.session.customerId) {
      return next(new AppError('You are not logged in. Please log in to access.', 401));
    }

    // Get customer from database
    const customer = await Customer.findById(req.session.customerId);

    // Check if customer still exists
    if (!customer) {
      return next(
        new AppError('The customer belonging to this session no longer exists.', 401)
      );
    }

    // Add customer to request object
    req.customer = customer;
    next();
  } catch (error) {
    next(error);
  }
};

// Middleware to restrict access to specific admin roles
export const restrictTo = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Check if admin has required role
    if (!roles.includes(req.admin.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403)
      );
    }
    next();
  };
};

