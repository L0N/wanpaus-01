import api from './api';
import { Admin, ApiResponse, PaginatedResponse, DashboardStats } from '../types';

// Get all admins
export const getAllAdmins = async () => {
  const response = await api.get<PaginatedResponse<{ admins: Admin[] }>>(
    '/admin'
  );
  return response.data;
};

// Get admin by ID
export const getAdminById = async (id: string) => {
  const response = await api.get<ApiResponse<{ admin: Admin }>>(
    `/admin/${id}`
  );
  return response.data;
};

// Create admin
export const createAdmin = async (adminData: {
  name: string;
  email: string;
  password: string;
  role?: 'admin' | 'superadmin';
}) => {
  const response = await api.post<ApiResponse<{ admin: Admin }>>(
    '/admin',
    adminData
  );
  return response.data;
};

// Update admin
export const updateAdmin = async (
  id: string,
  adminData: {
    name?: string;
    password?: string;
    role?: 'admin' | 'superadmin';
  }
) => {
  const response = await api.patch<ApiResponse<{ admin: Admin }>>(
    `/admin/${id}`,
    adminData
  );
  return response.data;
};

// Delete admin
export const deleteAdmin = async (id: string) => {
  const response = await api.delete<ApiResponse<null>>(
    `/admin/${id}`
  );
  return response.data;
};

// Get admin audit trail
export const getAdminAuditTrail = async (id: string) => {
  const response = await api.get<ApiResponse<{ auditTrail: any[] }>>(
    `/admin/${id}/audit-trail`
  );
  return response.data;
};

// Generate weekly report
export const generateWeeklyReport = async () => {
  const response = await api.post<ApiResponse<null>>(
    '/admin/reports/weekly'
  );
  return response.data;
};

// Get dashboard stats
export const getDashboardStats = async () => {
  const response = await api.get<ApiResponse<DashboardStats>>(
    '/admin/dashboard/stats'
  );
  return response.data;
};

