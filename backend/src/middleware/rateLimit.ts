import { rateLimit } from 'express-rate-limit';
import { AppError } from './errorHandler';

// Create a rate limiter for login attempts
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login attempts per window
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: 'Too many login attempts from this IP, please try again after 15 minutes',
  handler: (req, res, next, options) => {
    next(new AppError('Too many login attempts. Please try again later.', 429));
  }
});

// Create a rate limiter for one-time login link requests
export const oneTimeLinkLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login link requests from this IP, please try again after an hour',
  handler: (req, res, next, options) => {
    next(new AppError('Too many login link requests. Please try again later.', 429));
  }
});

// Create a rate limiter for API requests
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many requests from this IP, please try again after 15 minutes',
  handler: (req, res, next, options) => {
    next(new AppError('Too many requests. Please try again later.', 429));
  }
});

