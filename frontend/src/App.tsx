import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

// Layouts
import AdminLayout from './components/layouts/AdminLayout';
import CustomerLayout from './components/layouts/CustomerLayout';
import AuthLayout from './components/layouts/AuthLayout';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminLoans from './pages/admin/Loans';
import AdminLoanDetails from './pages/admin/LoanDetails';
import AdminCustomers from './pages/admin/Customers';
import AdminCustomerDetails from './pages/admin/CustomerDetails';
import AdminSettings from './pages/admin/Settings';

// Customer Pages
import CustomerDashboard from './pages/customer/Dashboard';
import CustomerLoanDetails from './pages/customer/LoanDetails';
import CustomerApplyLoan from './pages/customer/ApplyLoan';
import CustomerProfile from './pages/customer/Profile';

// Auth Pages
import AdminLogin from './pages/auth/AdminLogin';
import CustomerLoginRequest from './pages/auth/CustomerLoginRequest';
import CustomerLoginVerify from './pages/auth/CustomerLoginVerify';

// Error Pages
import NotFound from './pages/errors/NotFound';

// Protected Route Components
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated || user?.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  
  return <>{children}</>;
};

const CustomerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated || user?.role !== 'customer') {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <Routes>
      {/* Admin Routes */}
      <Route path="/admin" element={
        <AdminRoute>
          <AdminLayout />
        </AdminRoute>
      }>
        <Route index element={<AdminDashboard />} />
        <Route path="loans" element={<AdminLoans />} />
        <Route path="loans/:id" element={<AdminLoanDetails />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="customers/:id" element={<AdminCustomerDetails />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* Customer Routes */}
      <Route path="/dashboard" element={
        <CustomerRoute>
          <CustomerLayout />
        </CustomerRoute>
      }>
        <Route index element={<CustomerDashboard />} />
        <Route path="loans/:id" element={<CustomerLoanDetails />} />
        <Route path="apply" element={<CustomerApplyLoan />} />
        <Route path="profile" element={<CustomerProfile />} />
      </Route>

      {/* Auth Routes */}
      <Route path="/" element={<AuthLayout />}>
        <Route index element={<Navigate to="/login" replace />} />
        <Route path="admin/login" element={<AdminLogin />} />
        <Route path="login" element={<CustomerLoginRequest />} />
        <Route path="login/verify" element={<CustomerLoginVerify />} />
      </Route>

      {/* Error Routes */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default App;

