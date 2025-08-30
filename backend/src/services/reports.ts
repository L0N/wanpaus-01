import { Loan, Admin, Customer } from '../models';
import { emailService } from './email';
import config from '../config';
import { logger } from '../utils/logger';

// Reports service class
export class ReportsService {
  // Generate weekly report
  static async generateWeeklyReport(): Promise<string> {
    try {
      // Get all loans
      const loans = await Loan.find().populate('customerId', 'name email');

      // Get all admins
      const admins = await Admin.find();

      // Count loans by status
      const loansByStatus = {
        Pending: 0,
        Approved: 0,
        Active: 0,
        Closed: 0,
        Overdue: 0
      };

      // Calculate total loan amount
      let totalLoanAmount = 0;
      let totalOutstandingAmount = 0;
      let totalPaidAmount = 0;

      // Process loans
      loans.forEach(loan => {
        // Count by status
        loansByStatus[loan.status as keyof typeof loansByStatus]++;

        // Calculate amounts
        totalLoanAmount += loan.loanAmount;

        // Calculate outstanding amount
        const outstandingAmount =
          loan.status === 'Closed'
            ? 0
            : loan.amortizationSchedule[loan.amortizationSchedule.length - 1]
                .closingPrincipal;
        totalOutstandingAmount += outstandingAmount;

        // Calculate paid amount
        const paidAmount = loan.payments.reduce(
          (total, payment) => total + payment.amount,
          0
        );
        totalPaidAmount += paidAmount;
      });

      // Get admin activity
      const adminActivity: { [key: string]: number } = {};
      admins.forEach(admin => {
        adminActivity[admin.name] = admin.auditTrail.filter(
          entry =>
            new Date(entry.timestamp).getTime() >
            Date.now() - 7 * 24 * 60 * 60 * 1000
        ).length;
      });

      // Generate HTML report
      const html = `
        <div style="font-family: Arial, sans-serif;">
          <h2>Loan Summary</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <tr style="background-color: #f2f2f2;">
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Status</th>
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Count</th>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Pending</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${loansByStatus.Pending}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Approved</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${loansByStatus.Approved}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Active</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${loansByStatus.Active}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Closed</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${loansByStatus.Closed}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Overdue</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${loansByStatus.Overdue}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;"><strong>Total</strong></td>
              <td style="padding: 10px; border: 1px solid #ddd;"><strong>${
                loansByStatus.Pending +
                loansByStatus.Approved +
                loansByStatus.Active +
                loansByStatus.Closed +
                loansByStatus.Overdue
              }</strong></td>
            </tr>
          </table>

          <h2>Financial Summary</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <tr style="background-color: #f2f2f2;">
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Metric</th>
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Amount (${
                config.loan.currency
              })</th>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Total Loan Amount</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${totalLoanAmount.toFixed(
                2
              )}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Total Outstanding Amount</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${totalOutstandingAmount.toFixed(
                2
              )}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Total Paid Amount</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${totalPaidAmount.toFixed(
                2
              )}</td>
            </tr>
          </table>

          <h2>Admin Activity (Last 7 Days)</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr style="background-color: #f2f2f2;">
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Admin</th>
              <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Actions</th>
            </tr>
            ${Object.entries(adminActivity)
              .map(
                ([name, count]) => `
              <tr>
                <td style="padding: 10px; border: 1px solid #ddd;">${name}</td>
                <td style="padding: 10px; border: 1px solid #ddd;">${count}</td>
              </tr>
            `
              )
              .join('')}
          </table>
        </div>
      `;

      return html;
    } catch (error) {
      logger.error(`Error generating weekly report: ${(error as Error).message}`);
      throw new Error('Error generating weekly report');
    }
  }

  // Send weekly report
  static async sendWeeklyReport(): Promise<void> {
    try {
      // Generate report
      const reportHtml = await this.generateWeeklyReport();

      // Send report
      await emailService.sendWeeklyReport(
        config.reporting.weeklyReportEmail,
        reportHtml
      );

      logger.info('Weekly report sent successfully');
    } catch (error) {
      logger.error(`Error sending weekly report: ${(error as Error).message}`);
      throw new Error('Error sending weekly report');
    }
  }

  // Get overdue loans
  static async getOverdueLoans(): Promise<any[]> {
    try {
      // Get all overdue loans
      const overdueLoans = await Loan.find({ status: 'Overdue' }).populate(
        'customerId',
        'name email phone'
      );

      return overdueLoans;
    } catch (error) {
      logger.error(`Error getting overdue loans: ${(error as Error).message}`);
      throw new Error('Error getting overdue loans');
    }
  }

  // Get loans by customer
  static async getLoansByCustomer(customerId: string): Promise<any[]> {
    try {
      // Get all loans for customer
      const loans = await Loan.find({ customerId });

      return loans;
    } catch (error) {
      logger.error(
        `Error getting loans by customer: ${(error as Error).message}`
      );
      throw new Error('Error getting loans by customer');
    }
  }

  // Get loans by status
  static async getLoansByStatus(status: string): Promise<any[]> {
    try {
      // Get all loans with specified status
      const loans = await Loan.find({ status }).populate(
        'customerId',
        'name email phone'
      );

      return loans;
    } catch (error) {
      logger.error(`Error getting loans by status: ${(error as Error).message}`);
      throw new Error('Error getting loans by status');
    }
  }

  // Get customer count
  static async getCustomerCount(): Promise<number> {
    try {
      // Get count of all customers
      const count = await Customer.countDocuments();

      return count;
    } catch (error) {
      logger.error(`Error getting customer count: ${(error as Error).message}`);
      throw new Error('Error getting customer count');
    }
  }

  // Get loan count
  static async getLoanCount(): Promise<number> {
    try {
      // Get count of all loans
      const count = await Loan.countDocuments();

      return count;
    } catch (error) {
      logger.error(`Error getting loan count: ${(error as Error).message}`);
      throw new Error('Error getting loan count');
    }
  }

  // Get total loan amount
  static async getTotalLoanAmount(): Promise<number> {
    try {
      // Get all loans
      const loans = await Loan.find();

      // Calculate total loan amount
      const totalLoanAmount = loans.reduce(
        (total, loan) => total + loan.loanAmount,
        0
      );

      return totalLoanAmount;
    } catch (error) {
      logger.error(
        `Error getting total loan amount: ${(error as Error).message}`
      );
      throw new Error('Error getting total loan amount');
    }
  }

  // Get total outstanding amount
  static async getTotalOutstandingAmount(): Promise<number> {
    try {
      // Get all active and overdue loans
      const loans = await Loan.find({
        status: { $in: ['Active', 'Overdue'] }
      });

      // Calculate total outstanding amount
      let totalOutstandingAmount = 0;
      loans.forEach(loan => {
        const outstandingAmount =
          loan.amortizationSchedule[loan.amortizationSchedule.length - 1]
            .closingPrincipal;
        totalOutstandingAmount += outstandingAmount;
      });

      return totalOutstandingAmount;
    } catch (error) {
      logger.error(
        `Error getting total outstanding amount: ${(error as Error).message}`
      );
      throw new Error('Error getting total outstanding amount');
    }
  }
}

