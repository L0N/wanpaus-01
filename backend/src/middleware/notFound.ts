import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

// Middleware to handle 404 errors
export const notFound = (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(`Not found - ${req.originalUrl}`, 404));
};

