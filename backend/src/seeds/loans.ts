import { Loan, Customer } from '../models';
import { logger } from '../utils/logger';
import { LoanCalculator } from '../services/loanCalculator';

// Seed loan data
export const seedLoans = async () => {
  try {
    // Check if loans already exist
    const loanCount = await Loan.countDocuments();
    if (loanCount > 0) {
      logger.info('Loans already exist, skipping seed');
      return;
    }

    // Get customers
    const customers = await Customer.find();
    if (customers.length === 0) {
      logger.error('No customers found, cannot seed loans');
      return;
    }

    // Create loans
    const loans = [];

    // Create a pending loan
    const pendingLoan = await Loan.create({
      customerId: customers[0]._id,
      loanAmount: 1000,
      weeklyInterestRate: 0.02,
      termWeeks: 12,
      purpose: 'Home renovation',
      fixedInstallment: LoanCalculator.calculateInstallment(1000, 0.02, 12),
      status: 'Pending'
    });
    loans.push(pendingLoan);

    // Create an approved loan
    const approvedLoan = await Loan.create({
      customerId: customers[0]._id,
      loanAmount: 2000,
      weeklyInterestRate: 0.02,
      termWeeks: 24,
      purpose: 'Education',
      fixedInstallment: LoanCalculator.calculateInstallment(2000, 0.02, 24),
      status: 'Approved'
    });
    loans.push(approvedLoan);

    // Create an active loan
    const activeLoan = await Loan.create({
      customerId: customers[1]._id,
      loanAmount: 1500,
      weeklyInterestRate: 0.02,
      termWeeks: 16,
      purpose: 'Business',
      fixedInstallment: LoanCalculator.calculateInstallment(1500, 0.02, 16),
      status: 'Active'
    });

    // Add some payments to the active loan
    activeLoan.makePayment(activeLoan.fixedInstallment, 'regular', 'First payment');
    activeLoan.makePayment(activeLoan.fixedInstallment, 'regular', 'Second payment');
    await activeLoan.save();
    loans.push(activeLoan);

    // Update customer loans array
    for (const customer of customers) {
      const customerLoans = loans.filter(
        loan => loan.customerId.toString() === customer._id.toString()
      );
      customer.loans = customerLoans.map(loan => loan._id);
      await customer.save();
    }

    logger.info(`Created ${loans.length} loans`);
  } catch (error) {
    logger.error(`Error seeding loans: ${(error as Error).message}`);
    throw error;
  }
};

