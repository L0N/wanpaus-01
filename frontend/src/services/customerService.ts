import api from './api';
import { Customer, ApiResponse, PaginatedResponse } from '../types';

// Get all customers (admin)
export const getAllCustomers = async (filters?: {
  name?: string;
  email?: string;
}) => {
  const params = new URLSearchParams();
  
  if (filters?.name) {
    params.append('name', filters.name);
  }
  
  if (filters?.email) {
    params.append('email', filters.email);
  }
  
  const response = await api.get<PaginatedResponse<{ customers: Customer[] }>>(
    `/customers/admin?${params.toString()}`
  );
  return response.data;
};

// Get customer by ID (admin)
export const getCustomerById = async (id: string) => {
  const response = await api.get<ApiResponse<{ customer: Customer }>>(
    `/customers/admin/${id}`
  );
  return response.data;
};

// Create customer (admin)
export const createCustomer = async (customerData: {
  name: string;
  email: string;
  phone: string;
}) => {
  const response = await api.post<ApiResponse<{ customer: Customer }>>(
    '/customers/admin',
    customerData
  );
  return response.data;
};

// Update customer (admin)
export const updateCustomer = async (
  id: string,
  customerData: {
    name?: string;
    phone?: string;
  }
) => {
  const response = await api.patch<ApiResponse<{ customer: Customer }>>(
    `/customers/admin/${id}`,
    customerData
  );
  return response.data;
};

