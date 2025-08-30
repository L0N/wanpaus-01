import mongoose, { Document, Schema } from 'mongoose';
import crypto from 'crypto';
import config from '../config';

// Interface for Amortization Schedule Entry
interface IAmortizationEntry {
  period: number;
  openingPrincipal: number;
  interest: number;
  principalPayment: number;
  installment: number;
  closingPrincipal: number;
  missed: boolean;
  newPrincipal?: number;
}

// Interface for Payment
interface IPayment {
  date: Date;
  amount: number;
  type: 'regular' | 'lump_sum';
  notes?: string;
}

// Interface for Loan document
export interface ILoan extends Document {
  customerId: mongoose.Types.ObjectId;
  loanAmount: number;
  weeklyInterestRate: number;
  termWeeks: number;
  purpose?: string;
  status: 'Pending' | 'Approved' | 'Active' | 'Closed' | 'Overdue';
  fixedInstallment: number;
  missedWeeks: number[];
  lateFee: number;
  amortizationSchedule: IAmortizationEntry[];
  payments: IPayment[];
  createdAt: Date;
  updatedAt: Date;
  calculateInstallment(): number;
  generateAmortizationSchedule(): IAmortizationEntry[];
  markMissedPayment(period: number): void;
  makePayment(amount: number, type: 'regular' | 'lump_sum', notes?: string): void;
  updateStatus(): void;
}

// Loan schema
const LoanSchema: Schema = new Schema(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required']
    },
    loanAmount: {
      type: Number,
      required: [true, 'Loan amount is required'],
      min: [100, 'Loan amount must be at least 100']
    },
    weeklyInterestRate: {
      type: Number,
      required: [true, 'Weekly interest rate is required'],
      min: [0.001, 'Weekly interest rate must be at least 0.1%'],
      max: [0.1, 'Weekly interest rate cannot exceed 10%']
    },
    termWeeks: {
      type: Number,
      required: [true, 'Term weeks is required'],
      min: [1, 'Term weeks must be at least 1'],
      max: [config.loan.maxTermWeeks, `Term weeks cannot exceed ${config.loan.maxTermWeeks}`]
    },
    purpose: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Active', 'Closed', 'Overdue'],
      default: 'Pending'
    },
    fixedInstallment: {
      type: Number,
      required: true
    },
    missedWeeks: [Number],
    lateFee: {
      type: Number,
      default: 0
    },
    amortizationSchedule: [
      {
        period: Number,
        openingPrincipal: Number,
        interest: Number,
        principalPayment: Number,
        installment: Number,
        closingPrincipal: Number,
        missed: {
          type: Boolean,
          default: false
        },
        newPrincipal: Number
      }
    ],
    payments: [
      {
        date: {
          type: Date,
          default: Date.now
        },
        amount: {
          type: Number,
          required: true
        },
        type: {
          type: String,
          enum: ['regular', 'lump_sum'],
          default: 'regular'
        },
        notes: String
      }
    ]
  },
  {
    timestamps: true
  }
);

// Create compound index for faster queries
LoanSchema.index({ customerId: 1, status: 1 });

// Encrypt sensitive data before saving
LoanSchema.pre('save', function (next) {
  // Only encrypt if the field is modified
  if (this.isModified('loanAmount') || this.isModified('purpose')) {
    try {
      // Create cipher using the encryption key
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(
        config.encryption.algorithm,
        Buffer.from(config.encryption.key),
        iv
      );
      
      // Encrypt the purpose if it exists
      if (this.purpose) {
        let encrypted = cipher.update(this.purpose, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        this.purpose = `${iv.toString('hex')}:${encrypted}`;
      }
    } catch (error) {
      return next(error as Error);
    }
  }
  
  next();
});

// Calculate fixed installment using Excel-style formula
LoanSchema.methods.calculateInstallment = function (): number {
  const rate = this.weeklyInterestRate;
  const nper = this.termWeeks;
  const pv = this.loanAmount;
  
  // Formula: PMT = (PV * rate) / (1 - (1 + rate)^(-nper))
  const installment = (pv * rate) / (1 - Math.pow(1 + rate, -nper));
  
  // Round to 2 decimal places
  return Math.round(installment * 100) / 100;
};

// Generate amortization schedule
LoanSchema.methods.generateAmortizationSchedule = function (): IAmortizationEntry[] {
  const schedule: IAmortizationEntry[] = [];
  let openingPrincipal = this.loanAmount;
  const installment = this.fixedInstallment;
  const rate = this.weeklyInterestRate;
  
  for (let period = 1; period <= this.termWeeks; period++) {
    // Calculate interest for this period
    const interest = openingPrincipal * rate;
    
    // Calculate principal payment
    const principalPayment = installment - interest;
    
    // Calculate closing principal
    const closingPrincipal = openingPrincipal - principalPayment;
    
    // Add entry to schedule
    schedule.push({
      period,
      openingPrincipal,
      interest,
      principalPayment,
      installment,
      closingPrincipal,
      missed: false
    });
    
    // Update opening principal for next period
    openingPrincipal = closingPrincipal;
  }
  
  return schedule;
};

// Mark a payment as missed
LoanSchema.methods.markMissedPayment = function (period: number): void {
  // Check if period is valid
  if (period < 1 || period > this.termWeeks) {
    throw new Error('Invalid period');
  }
  
  // Check if period is already marked as missed
  if (this.missedWeeks.includes(period)) {
    throw new Error('Payment already marked as missed');
  }
  
  // Add period to missed weeks
  this.missedWeeks.push(period);
  
  // Calculate late fee (5% of initial loan amount)
  const lateFee = this.loanAmount * (config.loan.lateFeePercentage / 100);
  this.lateFee += lateFee;
  
  // Update amortization schedule
  const entry = this.amortizationSchedule[period - 1];
  entry.missed = true;
  
  // Calculate new principal (Opening Principal + Interest + Late Fee)
  entry.newPrincipal = entry.openingPrincipal + entry.interest + lateFee;
  
  // Update subsequent entries in the schedule
  for (let i = period; i < this.amortizationSchedule.length; i++) {
    const prevEntry = this.amortizationSchedule[i - 1];
    const currentEntry = this.amortizationSchedule[i];
    
    // Update opening principal based on previous entry
    currentEntry.openingPrincipal = prevEntry.missed
      ? prevEntry.newPrincipal!
      : prevEntry.closingPrincipal;
    
    // Recalculate interest (based on original Opening Principal, no compounding)
    // currentEntry.interest remains the same
    
    // Recalculate principal payment
    currentEntry.principalPayment = this.fixedInstallment - currentEntry.interest;
    
    // Recalculate closing principal
    currentEntry.closingPrincipal =
      currentEntry.openingPrincipal - currentEntry.principalPayment;
  }
  
  // Update loan status
  this.updateStatus();
};

// Make a payment
LoanSchema.methods.makePayment = function (
  amount: number,
  type: 'regular' | 'lump_sum' = 'regular',
  notes?: string
): void {
  // Add payment to payments array
  this.payments.push({
    date: new Date(),
    amount,
    type,
    notes
  });
  
  // If it's a lump sum payment, close the loan
  if (type === 'lump_sum') {
    this.status = 'Closed';
  } else {
    // Update loan status
    this.updateStatus();
  }
};

// Update loan status
LoanSchema.methods.updateStatus = function (): void {
  // Count total payments made
  const totalPayments = this.payments.reduce(
    (sum: number, payment: IPayment) => sum + payment.amount,
    0
  );
  
  // Calculate total amount due
  const totalDue = this.fixedInstallment * this.termWeeks + this.lateFee;
  
  // Check if loan is fully paid
  if (totalPayments >= totalDue) {
    this.status = 'Closed';
    return;
  }
  
  // Check if loan is overdue
  const currentDate = new Date();
  const loanStartDate = this.createdAt;
  const loanEndDate = new Date(loanStartDate);
  loanEndDate.setDate(loanEndDate.getDate() + this.termWeeks * 7);
  
  if (currentDate > loanEndDate && this.status !== 'Closed') {
    this.status = 'Overdue';
    return;
  }
  
  // If loan is approved and has payments, set status to Active
  if (this.status === 'Approved' && this.payments.length > 0) {
    this.status = 'Active';
  }
};

// Pre-save hook to calculate installment and generate amortization schedule
LoanSchema.pre('save', function (next) {
  // If this is a new loan or the loan amount, interest rate, or term has changed
  if (
    this.isNew ||
    this.isModified('loanAmount') ||
    this.isModified('weeklyInterestRate') ||
    this.isModified('termWeeks')
  ) {
    // Calculate fixed installment
    this.fixedInstallment = this.calculateInstallment();
    
    // Generate amortization schedule
    this.amortizationSchedule = this.generateAmortizationSchedule();
  }
  
  next();
});

// Create and export the Loan model
const Loan = mongoose.model<ILoan>('Loan', LoanSchema);
export default Loan;

