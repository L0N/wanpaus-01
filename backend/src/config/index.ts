import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Configuration object
const config = {
  // Server configuration
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  
  // MongoDB configuration
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/wanpaus'
  },
  
  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  },
  
  // Session configuration
  session: {
    secret: process.env.SESSION_SECRET || 'super-secret',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  },
  
  // Email configuration
  email: {
    host: process.env.EMAIL_HOST || '',
    port: parseInt(process.env.EMAIL_PORT || '587', 10),
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
    from: process.env.EMAIL_FROM || 'noreply@wanpaus.com'
  },
  
  // Frontend URL
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  
  // Encryption configuration
  encryption: {
    key: process.env.ENCRYPTION_KEY || 'your-32-character-encryption-key',
    algorithm: 'aes-256-cbc'
  },
  
  // Loan configuration
  loan: {
    maxTermWeeks: 24,
    lateFeePercentage: 5, // 5% of initial loan amount
    currency: process.env.CURRENCY || 'PGK'
  },
  
  // Reporting configuration
  reporting: {
    weeklyReportEmail: process.env.WEEKLY_REPORT_EMAIL || 'shacco21@gmail.com'
  },
  
  // One-time token configuration
  oneTimeToken: {
    expiresIn: 60 * 60 * 1000 // 1 hour
  }
};

export default config;

