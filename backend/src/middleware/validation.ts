import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
import { AppError } from './errorHandler';

// Middleware to validate request data
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Execute all validations
    await Promise.all(validations.map(validation => validation.run(req)));

    // Check for validation errors
    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    // Format validation errors
    const extractedErrors: string[] = [];
    errors.array().map(err => extractedErrors.push(err.msg));

    // Return validation errors
    return next(new AppError(extractedErrors.join(', '), 400));
  };
};

// Sanitize request data to prevent NoSQL injection
export const sanitizeData = (req: Request, res: Response, next: NextFunction) => {
  // Function to sanitize a value
  const sanitize = (value: any): any => {
    if (typeof value === 'string') {
      // Remove $ and . characters from strings to prevent NoSQL injection
      return value.replace(/[$]/g, '').replace(/\./g, '');
    } else if (typeof value === 'object' && value !== null) {
      // Recursively sanitize objects
      if (Array.isArray(value)) {
        return value.map(item => sanitize(item));
      } else {
        const sanitizedObj: { [key: string]: any } = {};
        for (const key in value) {
          if (Object.prototype.hasOwnProperty.call(value, key)) {
            // Sanitize both key and value
            const sanitizedKey = sanitize(key);
            sanitizedObj[sanitizedKey] = sanitize(value[key]);
          }
        }
        return sanitizedObj;
      }
    }
    return value;
  };

  // Sanitize request body, params, and query
  if (req.body) req.body = sanitize(req.body);
  if (req.params) req.params = sanitize(req.params);
  if (req.query) req.query = sanitize(req.query);

  next();
};

