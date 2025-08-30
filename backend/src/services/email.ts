import nodemailer from 'nodemailer';
import config from '../config';
import { logger } from '../utils/logger';

// Interface for email options
interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// Email service class
class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Create a transporter
    this.transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465, // true for 465, false for other ports
      auth: {
        user: config.email.user,
        pass: config.email.pass
      }
    });
  }

  // Send an email
  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      // Create email options
      const mailOptions = {
        from: `"WanPaus Payday Loans" <${config.email.from}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || options.html.replace(/<[^>]*>/g, '')
      };

      // Send email
      await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent to ${options.to}`);
    } catch (error) {
      logger.error(`Error sending email: ${(error as Error).message}`);
      throw new Error('Error sending email');
    }
  }

  // Send a one-time login link
  async sendLoginLink(
    email: string,
    name: string,
    token: string
  ): Promise<void> {
    const loginUrl = `${config.frontendUrl}/login/verify?token=${token}&email=${encodeURIComponent(email)}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #4a5568;">WanPaus Payday Loans</h1>
        </div>
        <div style="margin-bottom: 20px;">
          <p>Hello ${name},</p>
          <p>You requested a login link for your WanPaus Payday Loans account.</p>
          <p>Please click the button below to log in to your account. This link is valid for 1 hour.</p>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${loginUrl}" style="background-color: #4a5568; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">Log In to Your Account</a>
        </div>
        <div style="margin-top: 20px; font-size: 14px; color: #718096;">
          <p>If you didn't request this link, you can safely ignore this email.</p>
          <p>For security reasons, this link will expire in 1 hour.</p>
        </div>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; font-size: 12px; color: #a0aec0;">
          <p>&copy; ${new Date().getFullYear()} WanPaus Payday Loans. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Your Login Link - WanPaus Payday Loans',
      html
    });
  }

  // Send a loan application notification to admin
  async sendLoanApplicationNotification(
    adminEmail: string,
    customerName: string,
    loanAmount: number,
    loanId: string
  ): Promise<void> {
    const viewUrl = `${config.frontendUrl}/admin/loans/${loanId}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #4a5568;">WanPaus Payday Loans</h1>
        </div>
        <div style="margin-bottom: 20px;">
          <p>Hello Admin,</p>
          <p>A new loan application has been submitted.</p>
          <p><strong>Customer:</strong> ${customerName}</p>
          <p><strong>Loan Amount:</strong> ${config.loan.currency} ${loanAmount.toFixed(2)}</p>
          <p>Please review the application at your earliest convenience.</p>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${viewUrl}" style="background-color: #4a5568; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">View Loan Application</a>
        </div>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; font-size: 12px; color: #a0aec0;">
          <p>&copy; ${new Date().getFullYear()} WanPaus Payday Loans. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.sendEmail({
      to: adminEmail,
      subject: 'New Loan Application - WanPaus Payday Loans',
      html
    });
  }

  // Send a weekly report
  async sendWeeklyReport(
    email: string,
    reportHtml: string
  ): Promise<void> {
    const date = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #4a5568;">WanPaus Payday Loans</h1>
          <h2 style="color: #718096;">Weekly Report - ${date}</h2>
        </div>
        <div style="margin-bottom: 20px;">
          <p>Hello,</p>
          <p>Please find below the weekly report for WanPaus Payday Loans.</p>
        </div>
        <div style="margin: 30px 0;">
          ${reportHtml}
        </div>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; font-size: 12px; color: #a0aec0;">
          <p>&copy; ${new Date().getFullYear()} WanPaus Payday Loans. All rights reserved.</p>
        </div>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: `Weekly Report - WanPaus Payday Loans - ${date}`,
      html
    });
  }
}

// Create and export a singleton instance
export const emailService = new EmailService();

