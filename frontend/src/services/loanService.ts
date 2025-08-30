import api from './api';
import { Loan, ApiResponse, PaginatedResponse } from '../types';

// Get all loans (admin)
export const getAdminLoans = async (filters?: {
  status?: string;
  customerId?: string;
}) => {
  const params = new URLSearchParams();
  
  if (filters?.status) {
    params.append('status', filters.status);
  }
  
  if (filters?.customerId) {
    params.append('customerId', filters.customerId);
  }
  
  const response = await api.get<PaginatedResponse<{ loans: Loan[] }>>(
    `/loans/admin?${params.toString()}`
  );
  return response.data;
};

// Get loan by ID (admin)
export const getAdminLoanById = async (id: string) => {
  const response = await api.get<ApiResponse<{ loan: Loan }>>(
    `/loans/admin/${id}`
  );
  return response.data;
};

// Create loan (admin)
export const createLoan = async (loanData: {
  customerId: string;
  loanAmount: number;
  weeklyInterestRate: number;
  termWeeks: number;
  purpose?: string;
}) => {
  const response = await api.post<ApiResponse<{ loan: Loan }>>(
    '/loans/admin',
    loanData
  );
  return response.data;
};

// Update loan (admin)
export const updateLoan = async (id: string, data: { status: string }) => {
  const response = await api.patch<ApiResponse<{ loan: Loan }>>(
    `/loans/admin/${id}`,
    data
  );
  return response.data;
};

// Mark missed payment (admin)
export const markMissedPayment = async (id: string, period: number) => {
  const response = await api.post<ApiResponse<{ loan: Loan }>>(
    `/loans/admin/${id}/missed-payment`,
    { period }
  );
  return response.data;
};

// Make payment (admin)
export const makeAdminPayment = async (
  id: string,
  paymentData: {
    amount: number;
    type?: 'regular' | 'lump_sum';
    notes?: string;
  }
) => {
  const response = await api.post<ApiResponse<{ loan: Loan }>>(
    `/loans/admin/${id}/payment`,
    paymentData
  );
  return response.data;
};

// Export loan schedule to Excel (admin)
export const exportLoanToExcel = async (
  id: string,
  options?: {
    includeCustomerInfo?: boolean;
    includePayments?: boolean;
    includeMissedPayments?: boolean;
  }
) => {
  const params = new URLSearchParams();
  
  if (options?.includeCustomerInfo) {
    params.append('includeCustomerInfo', 'true');
  }
  
  if (options?.includePayments) {
    params.append('includePayments', 'true');
  }
  
  if (options?.includeMissedPayments) {
    params.append('includeMissedPayments', 'true');
  }
  
  const response = await api.get(
    `/loans/admin/${id}/export/excel?${params.toString()}`,
    { responseType: 'blob' }
  );
  
  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `loan-schedule-${id}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  
  return true;
};

// Export loan schedule to PDF (admin)
export const exportLoanToPDF = async (
  id: string,
  options?: {
    includeCustomerInfo?: boolean;
    includePayments?: boolean;
    includeMissedPayments?: boolean;
  }
) => {
  const params = new URLSearchParams();
  
  if (options?.includeCustomerInfo) {
    params.append('includeCustomerInfo', 'true');
  }
  
  if (options?.includePayments) {
    params.append('includePayments', 'true');
  }
  
  if (options?.includeMissedPayments) {
    params.append('includeMissedPayments', 'true');
  }
  
  const response = await api.get(
    `/loans/admin/${id}/export/pdf?${params.toString()}`,
    { responseType: 'blob' }
  );
  
  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `loan-schedule-${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  
  return true;
};

// Get customer loans
export const getCustomerLoans = async () => {
  const response = await api.get<PaginatedResponse<{ loans: Loan[] }>>(
    '/customers/me/loans'
  );
  return response.data;
};

// Get customer loan by ID
export const getCustomerLoanById = async (id: string) => {
  const response = await api.get<ApiResponse<{ loan: Loan }>>(
    `/customers/me/loans/${id}`
  );
  return response.data;
};

// Apply for loan (customer)
export const applyForLoan = async (loanData: {
  loanAmount: number;
  termWeeks: number;
  purpose?: string;
}) => {
  const response = await api.post<ApiResponse<{ loan: Loan }>>(
    '/customers/me/apply-for-loan',
    loanData
  );
  return response.data;
};

// Make payment (customer)
export const makeCustomerPayment = async (
  id: string,
  paymentData: {
    amount: number;
    type?: 'regular' | 'lump_sum';
    notes?: string;
  }
) => {
  const response = await api.post<ApiResponse<{ loan: Loan }>>(
    `/loans/customer/${id}/payment`,
    paymentData
  );
  return response.data;
};

