import { Customer } from '../models';
import { logger } from '../utils/logger';

// Seed customer data
export const seedCustomers = async () => {
  try {
    // Check if customers already exist
    const customerCount = await Customer.countDocuments();
    if (customerCount > 0) {
      logger.info('Customers already exist, skipping seed');
      return;
    }

    // Create customers
    const customers = await Customer.create([
      {
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '123-456-7890'
      },
      {
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '987-654-3210'
      }
    ]);

    logger.info(`Created ${customers.length} customers`);
    return customers;
  } catch (error) {
    logger.error(`Error seeding customers: ${(error as Error).message}`);
    throw error;
  }
};

