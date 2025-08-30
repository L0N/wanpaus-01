// User Types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'customer';
}

export interface Admin extends User {
  role: 'admin';
}

export interface Customer extends User {
  role: 'customer';
  phone: string;
}

// Loan Types
export interface AmortizationEntry {
  period: number;
  openingPrincipal: number;
  interest: number;
  principalPayment: number;
  installment: number;
  closingPrincipal: number;
  missed: boolean;
  newPrincipal?: number;
}

export interface Payment {
  _id: string;
  date: string;
  amount: number;
  type: 'regular' | 'lump_sum';
  notes?: string;
}

export interface Loan {
  _id: string;
  customerId: string | Customer;
  loanAmount: number;
  weeklyInterestRate: number;
  termWeeks: number;
  purpose?: string;
  status: 'Pending' | 'Approved' | 'Active' | 'Closed' | 'Overdue';
  fixedInstallment: number;
  missedWeeks: number[];
  lateFee: number;
  amortizationSchedule: AmortizationEntry[];
  payments: Payment[];
  createdAt: string;
  updatedAt: string;
}

// Auth Types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  status: string;
  data: {
    admin?: Admin;
    customer?: Customer;
  };
}

// API Response Types
export interface ApiResponse<T> {
  status: string;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  status: string;
  results: number;
  data: T;
}

// Dashboard Types
export interface DashboardStats {
  customerCount: number;
  loanCount: number;
  totalLoanAmount: number;
  totalOutstandingAmount: number;
  overdueLoansCount: number;
  pendingLoansCount: number;
  activeLoansCount: number;
}

