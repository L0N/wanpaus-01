import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { seedAdmin } from './admin';
import { seedCustomers } from './customers';
import { seedLoans } from './loans';
import { logger } from '../utils/logger';

// Load environment variables
dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/wanpaus';
    
    // MongoDB connection options
    const options = {
      autoIndex: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };

    await mongoose.connect(mongoURI, options);
    logger.info('MongoDB connected successfully');
  } catch (err: any) {
    logger.error(`MongoDB connection error: ${err.message}`);
    process.exit(1);
  }
};

// Seed database
const seedDB = async () => {
  try {
    logger.info('Seeding database...');

    // Seed admin
    await seedAdmin();

    // Seed customers
    await seedCustomers();

    // Seed loans
    await seedLoans();

    logger.info('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    logger.error(`Error seeding database: ${(error as Error).message}`);
    process.exit(1);
  }
};

// Run seeder
connectDB().then(() => {
  seedDB();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  process.exit(1);
});

