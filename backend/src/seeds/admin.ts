import { Admin } from '../models';
import { logger } from '../utils/logger';

// Seed admin data
export const seedAdmin = async () => {
  try {
    // Check if admin already exists
    const adminCount = await Admin.countDocuments();
    if (adminCount > 0) {
      logger.info('Admin already exists, skipping seed');
      return;
    }

    // Create admin
    const admin = await Admin.create({
      name: 'Admin User',
      email: 'shacco21@gmail.com',
      password: 'password123',
      role: 'superadmin'
    });

    logger.info(`Admin created: ${admin.name} (${admin.email})`);
  } catch (error) {
    logger.error(`Error seeding admin: ${(error as Error).message}`);
    throw error;
  }
};

