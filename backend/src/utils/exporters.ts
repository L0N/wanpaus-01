import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { Loan } from '../models';
import config from '../config';
import { logger } from './logger';
import { Readable } from 'stream';

// Interface for export options
interface ExportOptions {
  includeCustomerInfo?: boolean;
  includePayments?: boolean;
  includeMissedPayments?: boolean;
}

// Excel exporter class
export class ExcelExporter {
  // Export loan schedule to Excel
  static async exportLoanSchedule(
    loanId: string,
    options: ExportOptions = {}
  ): Promise<Buffer> {
    try {
      // Get loan from database
      const loan = await Loan.findById(loanId).populate(
        'customerId',
        'name email phone'
      );

      if (!loan) {
        throw new Error('Loan not found');
      }

      // Create a new workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'WanPaus Payday Loans';
      workbook.lastModifiedBy = 'WanPaus Payday Loans';
      workbook.created = new Date();
      workbook.modified = new Date();

      // Add a worksheet
      const worksheet = workbook.addWorksheet('Loan Schedule');

      // Add loan details
      worksheet.addRow(['WanPaus Payday Loans']);
      worksheet.addRow(['Loan Schedule']);
      worksheet.addRow([]);

      // Add customer info if requested
      if (options.includeCustomerInfo && loan.customerId) {
        const customer = loan.customerId as any;
        worksheet.addRow(['Customer Information']);
        worksheet.addRow(['Name', customer.name]);
        worksheet.addRow(['Email', customer.email]);
        worksheet.addRow(['Phone', customer.phone]);
        worksheet.addRow([]);
      }

      // Add loan details
      worksheet.addRow(['Loan Details']);
      worksheet.addRow(['Loan ID', loan._id.toString()]);
      worksheet.addRow(['Loan Amount', `${config.loan.currency} ${loan.loanAmount.toFixed(2)}`]);
      worksheet.addRow(['Weekly Interest Rate', `${(loan.weeklyInterestRate * 100).toFixed(2)}%`]);
      worksheet.addRow(['Term (Weeks)', loan.termWeeks]);
      worksheet.addRow(['Fixed Installment', `${config.loan.currency} ${loan.fixedInstallment.toFixed(2)}`]);
      worksheet.addRow(['Status', loan.status]);
      worksheet.addRow([]);

      // Add amortization schedule
      worksheet.addRow(['Amortization Schedule']);
      worksheet.addRow([
        'Period',
        'Opening Principal',
        'Interest',
        'Principal Payment',
        'Installment',
        'Closing Principal',
        'Missed',
        'New Principal'
      ]);

      // Add schedule rows
      loan.amortizationSchedule.forEach(entry => {
        worksheet.addRow([
          entry.period,
          entry.openingPrincipal.toFixed(2),
          entry.interest.toFixed(2),
          entry.principalPayment.toFixed(2),
          entry.installment.toFixed(2),
          entry.closingPrincipal.toFixed(2),
          entry.missed ? 'Yes' : 'No',
          entry.newPrincipal ? entry.newPrincipal.toFixed(2) : ''
        ]);
      });

      worksheet.addRow([]);

      // Add payments if requested
      if (options.includePayments && loan.payments.length > 0) {
        worksheet.addRow(['Payments']);
        worksheet.addRow(['Date', 'Amount', 'Type', 'Notes']);

        // Add payment rows
        loan.payments.forEach(payment => {
          worksheet.addRow([
            new Date(payment.date).toLocaleDateString(),
            payment.amount.toFixed(2),
            payment.type,
            payment.notes || ''
          ]);
        });

        worksheet.addRow([]);
      }

      // Add missed payments if requested
      if (options.includeMissedPayments && loan.missedWeeks.length > 0) {
        worksheet.addRow(['Missed Payments']);
        worksheet.addRow(['Period', 'Late Fee']);

        // Add missed payment rows
        loan.missedWeeks.forEach(period => {
          worksheet.addRow([
            period,
            (loan.loanAmount * (config.loan.lateFeePercentage / 100)).toFixed(2)
          ]);
        });

        worksheet.addRow([]);
      }

      // Add summary
      worksheet.addRow(['Summary']);
      worksheet.addRow(['Total Loan Amount', `${config.loan.currency} ${loan.loanAmount.toFixed(2)}`]);
      worksheet.addRow(['Total Interest', `${config.loan.currency} ${loan.amortizationSchedule.reduce((total, entry) => total + entry.interest, 0).toFixed(2)}`]);
      worksheet.addRow(['Total Late Fees', `${config.loan.currency} ${loan.lateFee.toFixed(2)}`]);
      worksheet.addRow(['Total Payments', `${config.loan.currency} ${loan.payments.reduce((total, payment) => total + payment.amount, 0).toFixed(2)}`]);

      // Style the worksheet
      worksheet.getColumn(1).width = 15;
      worksheet.getColumn(2).width = 20;
      worksheet.getColumn(3).width = 15;
      worksheet.getColumn(4).width = 20;
      worksheet.getColumn(5).width = 15;
      worksheet.getColumn(6).width = 20;
      worksheet.getColumn(7).width = 15;
      worksheet.getColumn(8).width = 20;

      // Write to buffer
      const buffer = await workbook.xlsx.writeBuffer();
      return buffer as Buffer;
    } catch (error) {
      logger.error(`Error exporting loan schedule to Excel: ${(error as Error).message}`);
      throw new Error('Error exporting loan schedule to Excel');
    }
  }
}

// PDF exporter class
export class PDFExporter {
  // Export loan schedule to PDF
  static async exportLoanSchedule(
    loanId: string,
    options: ExportOptions = {}
  ): Promise<Buffer> {
    try {
      // Get loan from database
      const loan = await Loan.findById(loanId).populate(
        'customerId',
        'name email phone'
      );

      if (!loan) {
        throw new Error('Loan not found');
      }

      // Create a new PDF document
      const doc = new PDFDocument({ margin: 50 });

      // Create a buffer to store the PDF
      const buffers: Buffer[] = [];
      const stream = new Readable();
      stream._read = () => {};

      doc.on('data', buffers.push.bind(buffers));
      let resolve: (value: Buffer) => void;
      let reject: (reason: Error) => void;
      const promise = new Promise<Buffer>((res, rej) => {
        resolve = res;
        reject = rej;
      });

      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      doc.on('error', err => {
        reject(err);
      });

      // Add title
      doc
        .fontSize(20)
        .text('WanPaus Payday Loans', { align: 'center' })
        .fontSize(16)
        .text('Loan Schedule', { align: 'center' })
        .moveDown();

      // Add customer info if requested
      if (options.includeCustomerInfo && loan.customerId) {
        const customer = loan.customerId as any;
        doc
          .fontSize(14)
          .text('Customer Information')
          .fontSize(12)
          .text(`Name: ${customer.name}`)
          .text(`Email: ${customer.email}`)
          .text(`Phone: ${customer.phone}`)
          .moveDown();
      }

      // Add loan details
      doc
        .fontSize(14)
        .text('Loan Details')
        .fontSize(12)
        .text(`Loan ID: ${loan._id.toString()}`)
        .text(`Loan Amount: ${config.loan.currency} ${loan.loanAmount.toFixed(2)}`)
        .text(`Weekly Interest Rate: ${(loan.weeklyInterestRate * 100).toFixed(2)}%`)
        .text(`Term (Weeks): ${loan.termWeeks}`)
        .text(`Fixed Installment: ${config.loan.currency} ${loan.fixedInstallment.toFixed(2)}`)
        .text(`Status: ${loan.status}`)
        .moveDown();

      // Add amortization schedule
      doc.fontSize(14).text('Amortization Schedule').moveDown();

      // Create a table for the schedule
      const tableTop = doc.y;
      const tableLeft = 50;
      const colWidth = 70;
      const rowHeight = 20;
      const textOptions = { width: colWidth, align: 'center' as const };

      // Add table headers
      doc
        .fontSize(10)
        .text('Period', tableLeft, tableTop, textOptions)
        .text('Opening', tableLeft + colWidth, tableTop, textOptions)
        .text('Interest', tableLeft + colWidth * 2, tableTop, textOptions)
        .text('Principal', tableLeft + colWidth * 3, tableTop, textOptions)
        .text('Installment', tableLeft + colWidth * 4, tableTop, textOptions)
        .text('Closing', tableLeft + colWidth * 5, tableTop, textOptions)
        .text('Missed', tableLeft + colWidth * 6, tableTop, textOptions);

      // Add table rows
      let rowTop = tableTop + rowHeight;
      loan.amortizationSchedule.forEach((entry, index) => {
        // Check if we need a new page
        if (rowTop > doc.page.height - 100) {
          doc.addPage();
          rowTop = 50;
        }

        doc
          .fontSize(8)
          .text(entry.period.toString(), tableLeft, rowTop, textOptions)
          .text(entry.openingPrincipal.toFixed(2), tableLeft + colWidth, rowTop, textOptions)
          .text(entry.interest.toFixed(2), tableLeft + colWidth * 2, rowTop, textOptions)
          .text(entry.principalPayment.toFixed(2), tableLeft + colWidth * 3, rowTop, textOptions)
          .text(entry.installment.toFixed(2), tableLeft + colWidth * 4, rowTop, textOptions)
          .text(entry.closingPrincipal.toFixed(2), tableLeft + colWidth * 5, rowTop, textOptions)
          .text(entry.missed ? 'Yes' : 'No', tableLeft + colWidth * 6, rowTop, textOptions);

        rowTop += rowHeight;
      });

      doc.moveDown(2);

      // Add payments if requested
      if (options.includePayments && loan.payments.length > 0) {
        doc.fontSize(14).text('Payments').moveDown();

        // Create a table for payments
        const paymentTableTop = doc.y;
        const paymentColWidth = 120;

        // Add table headers
        doc
          .fontSize(10)
          .text('Date', tableLeft, paymentTableTop, { width: paymentColWidth, align: 'center' })
          .text('Amount', tableLeft + paymentColWidth, paymentTableTop, { width: paymentColWidth, align: 'center' })
          .text('Type', tableLeft + paymentColWidth * 2, paymentTableTop, { width: paymentColWidth, align: 'center' });

        // Add table rows
        let paymentRowTop = paymentTableTop + rowHeight;
        loan.payments.forEach(payment => {
          // Check if we need a new page
          if (paymentRowTop > doc.page.height - 100) {
            doc.addPage();
            paymentRowTop = 50;
          }

          doc
            .fontSize(8)
            .text(new Date(payment.date).toLocaleDateString(), tableLeft, paymentRowTop, { width: paymentColWidth, align: 'center' })
            .text(payment.amount.toFixed(2), tableLeft + paymentColWidth, paymentRowTop, { width: paymentColWidth, align: 'center' })
            .text(payment.type, tableLeft + paymentColWidth * 2, paymentRowTop, { width: paymentColWidth, align: 'center' });

          paymentRowTop += rowHeight;
        });

        doc.moveDown(2);
      }

      // Add summary
      doc
        .fontSize(14)
        .text('Summary')
        .fontSize(12)
        .text(`Total Loan Amount: ${config.loan.currency} ${loan.loanAmount.toFixed(2)}`)
        .text(`Total Interest: ${config.loan.currency} ${loan.amortizationSchedule.reduce((total, entry) => total + entry.interest, 0).toFixed(2)}`)
        .text(`Total Late Fees: ${config.loan.currency} ${loan.lateFee.toFixed(2)}`)
        .text(`Total Payments: ${config.loan.currency} ${loan.payments.reduce((total, payment) => total + payment.amount, 0).toFixed(2)}`);

      // Add footer
      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc
          .fontSize(8)
          .text(
            `Generated on ${new Date().toLocaleDateString()} | Page ${i + 1} of ${pageCount}`,
            50,
            doc.page.height - 50,
            { align: 'center' }
          );
      }

      // Finalize the PDF
      doc.end();

      return promise;
    } catch (error) {
      logger.error(`Error exporting loan schedule to PDF: ${(error as Error).message}`);
      throw new Error('Error exporting loan schedule to PDF');
    }
  }
}

