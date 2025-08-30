import { Request, Response, NextFunction } from 'express';
import { body, param } from 'express-validator';
import { Admin } from '../models';
import { AppError } from '../middleware/errorHandler';
import { ReportsService } from '../services/reports';
import bcrypt from 'bcrypt';
import { logger } from '../utils/logger';

// Validation rules
export const createAdminValidation = [
  body('name').isString().withMessage('Name must be a string'),
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'superadmin'])
    .withMessage('Role must be either "admin" or "superadmin"')
];

export const updateAdminValidation = [
  param('id').isMongoId().withMessage('Please provide a valid admin ID'),
  body('name').optional().isString().withMessage('Name must be a string'),
  body('password')
    .optional()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'superadmin'])
    .withMessage('Role must be either "admin" or "superadmin"')
];

// Create a new admin
export const createAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, email, password, role = 'admin' } = req.body;

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return next(new AppError('Admin with that email already exists', 400));
    }

    // Create admin
    const admin = await Admin.create({
      name,
      email,
      password,
      role
    });

    // Add audit trail entry
    req.admin.addAuditTrail(
      'admin_created',
      `Admin ${name} (${email}) created with role ${role}`,
      '',
      JSON.stringify({ name, email, role })
    );
    await req.admin.save();

    // Send response
    res.status(201).json({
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

// Get all admins
export const getAllAdmins = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get admins
    const admins = await Admin.find().select('-auditTrail');

    // Send response
    res.status(200).json({
      status: 'success',
      results: admins.length,
      data: {
        admins
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get admin by ID
export const getAdminById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    // Get admin
    const admin = await Admin.findById(id).select('-auditTrail');
    if (!admin) {
      return next(new AppError('No admin found with that ID', 404));
    }

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        admin
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update admin
export const updateAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { name, password, role } = req.body;

    // Get admin
    const admin = await Admin.findById(id);
    if (!admin) {
      return next(new AppError('No admin found with that ID', 404));
    }

    // Update admin
    if (name) admin.name = name;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      admin.password = await bcrypt.hash(password, salt);
    }
    if (role) admin.role = role;

    // Save admin
    await admin.save();

    // Add audit trail entry
    req.admin.addAuditTrail(
      'admin_updated',
      `Admin ${admin.name} (${admin.email}) updated`,
      JSON.stringify({ name: admin.name, role: admin.role }),
      JSON.stringify({ name, role })
    );
    await req.admin.save();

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

// Delete admin
export const deleteAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    // Get admin
    const admin = await Admin.findById(id);
    if (!admin) {
      return next(new AppError('No admin found with that ID', 404));
    }

    // Check if admin is trying to delete themselves
    if (admin._id.toString() === req.admin._id.toString()) {
      return next(new AppError('You cannot delete yourself', 400));
    }

    // Delete admin
    await Admin.findByIdAndDelete(id);

    // Add audit trail entry
    req.admin.addAuditTrail(
      'admin_deleted',
      `Admin ${admin.name} (${admin.email}) deleted`,
      JSON.stringify(admin),
      ''
    );
    await req.admin.save();

    // Send response
    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (error) {
    next(error);
  }
};

// Get admin audit trail
export const getAdminAuditTrail = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    // Get admin
    const admin = await Admin.findById(id);
    if (!admin) {
      return next(new AppError('No admin found with that ID', 404));
    }

    // Send response
    res.status(200).json({
      status: 'success',
      results: admin.auditTrail.length,
      data: {
        auditTrail: admin.auditTrail
      }
    });
  } catch (error) {
    next(error);
  }
};

// Generate and send weekly report
export const generateWeeklyReport = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Generate and send report
    await ReportsService.sendWeeklyReport();

    // Add audit trail entry
    req.admin.addAuditTrail(
      'weekly_report_generated',
      'Weekly report generated and sent',
      '',
      ''
    );
    await req.admin.save();

    // Send response
    res.status(200).json({
      status: 'success',
      message: 'Weekly report generated and sent successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Get dashboard statistics
export const getDashboardStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get statistics
    const customerCount = await ReportsService.getCustomerCount();
    const loanCount = await ReportsService.getLoanCount();
    const totalLoanAmount = await ReportsService.getTotalLoanAmount();
    const totalOutstandingAmount = await ReportsService.getTotalOutstandingAmount();
    const overdueLoans = await ReportsService.getOverdueLoans();
    const pendingLoans = await ReportsService.getLoansByStatus('Pending');
    const activeLoans = await ReportsService.getLoansByStatus('Active');

    // Send response
    res.status(200).json({
      status: 'success',
      data: {
        customerCount,
        loanCount,
        totalLoanAmount,
        totalOutstandingAmount,
        overdueLoansCount: overdueLoans.length,
        pendingLoansCount: pendingLoans.length,
        activeLoansCount: activeLoans.length
      }
    });
  } catch (error) {
    next(error);
  }
};

