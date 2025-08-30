import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { 
  getAdminLoanById, 
  updateLoan, 
  markMissedPayment, 
  makeAdminPayment,
  exportLoanToExcel,
  exportLoanToPDF
} from '../../services/loanService';
import { Loan } from '../../types';

// Validation schema for payment
const PaymentSchema = Yup.object().shape({
  amount: Yup.number()
    .required('Payment amount is required')
    .positive('Payment amount must be positive')
    .min(1, 'Minimum payment amount is PGK 1'),
  type: Yup.string()
    .required('Payment type is required')
    .oneOf(['regular', 'lump_sum'], 'Invalid payment type'),
  notes: Yup.string()
    .max(200, 'Notes cannot exceed 200 characters')
});

const AdminLoanDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchLoan = async () => {
      try {
        setLoading(true);
        if (!id) return;
        
        const response = await getAdminLoanById(id);
        setLoan(response.data.loan);
      } catch (err: any) {
        console.error('Error fetching loan details:', err);
        setError(err.response?.data?.message || 'Failed to load loan details');
      } finally {
        setLoading(false);
      }
    };

    fetchLoan();
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      if (!id) return;
      
      await updateLoan(id, { status: newStatus });
      
      // Refresh loan data
      const response = await getAdminLoanById(id);
      setLoan(response.data.loan);
      
      setActionSuccess(`Loan status updated to ${newStatus}`);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setActionSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Error updating loan status:', err);
      setError(err.response?.data?.message || 'Failed to update loan status');
    }
  };

  const handleMarkMissed = async (period: number) => {
    try {
      if (!id) return;
      
      await markMissedPayment(id, period);
      
      // Refresh loan data
      const response = await getAdminLoanById(id);
      setLoan(response.data.loan);
      
      setActionSuccess(`Week ${period} marked as missed`);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setActionSuccess(null);
      }, 3000);
    } catch (err: any) {
      console.error('Error marking missed payment:', err);
      setError(err.response?.data?.message || 'Failed to mark missed payment');
    }
  };

  const handlePayment = async (values: {
    amount: number;
    type: 'regular' | 'lump_sum';
    notes?: string;
  }) => {
    try {
      if (!id) return;
      
      await makeAdminPayment(id, values);
      setPaymentSuccess(true);
      
      // Refresh loan data
      const response = await getAdminLoanById(id);
      setLoan(response.data.loan);
      
      // Hide payment form after successful payment
      setTimeout(() => {
        setShowPaymentForm(false);
        setPaymentSuccess(false);
      }, 3000);
    } catch (err: any) {
      console.error('Error making payment:', err);
      setError(err.response?.data?.message || 'Failed to process payment');
    }
  };

  const handleExportExcel = async () => {
    try {
      if (!id) return;
      await exportLoanToExcel(id, {
        includeCustomerInfo: true,
        includePayments: true,
        includeMissedPayments: true
      });
    } catch (err: any) {
      console.error('Error exporting to Excel:', err);
      setError(err.response?.data?.message || 'Failed to export to Excel');
    }
  };

  const handleExportPDF = async () => {
    try {
      if (!id) return;
      await exportLoanToPDF(id, {
        includeCustomerInfo: true,
        includePayments: true,
        includeMissedPayments: true
      });
    } catch (err: any) {
      console.error('Error exporting to PDF:', err);
      setError(err.response?.data?.message || 'Failed to export to PDF');
    }
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Approved':
        return 'bg-blue-100 text-blue-800';
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Closed':
        return 'bg-gray-100 text-gray-800';
      case 'Overdue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  return (
    <div>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Loan Details</h1>
        <button
          onClick={() => navigate('/admin/loans')}
          className="btn-outline"
        >
          Back to Loans
        </button>
      </div>
      
      {loading ? (
        <div className="flex justify-center mt-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : error ? (
        <div className="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      ) : loan ? (
        <div className="mt-6">
          {actionSuccess && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {actionSuccess}
            </div>
          )}
          
          {/* Loan Summary Card */}
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
              <div>
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Loan #{loan._id.substring(0, 8)}...
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  Created on {formatDate(loan.createdAt)}
                </p>
              </div>
              <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(loan.status)}`}>
                {loan.status}
              </span>
            </div>
            <div className="border-t border-gray-200">
              <dl>
                <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-500">Customer</dt>
                  <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                    {typeof loan.customerId === 'string' ? (
                      loan.customerId
                    ) : (
                      <Link
                        to={`/admin/customers/${loan.customerId._id}`}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        {loan.customerId.name} ({loan.customerId.email})
                      </Link>
                    )}
                  </dd>
                </div>
                <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-500">Loan Amount</dt>
                  <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                    PGK {loan.loanAmount.toFixed(2)}
                  </dd>
                </div>
                <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-500">Term</dt>
                  <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                    {loan.termWeeks} weeks
                  </dd>
                </div>
                <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-500">Weekly Interest Rate</dt>
                  <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                    {(loan.weeklyInterestRate * 100).toFixed(2)}%
                  </dd>
                </div>
                <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-500">Weekly Installment</dt>
                  <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                    PGK {loan.fixedInstallment.toFixed(2)}
                  </dd>
                </div>
                {loan.purpose && (
                  <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                    <dt className="text-sm font-medium text-gray-500">Purpose</dt>
                    <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                      {loan.purpose}
                    </dd>
                  </div>
                )}
                <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-500">Missed Payments</dt>
                  <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                    {loan.missedWeeks.length > 0 ? (
                      <span className="text-red-600">
                        {loan.missedWeeks.length} missed payment(s) - Weeks: {loan.missedWeeks.join(', ')}
                      </span>
                    ) : (
                      <span className="text-green-600">None</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-3">
            {/* Status Change Buttons */}
            {loan.status === 'Pending' && (
              <button
                onClick={() => handleStatusChange('Approved')}
                className="btn-primary"
              >
                Approve Loan
              </button>
            )}
            {loan.status === 'Approved' && (
              <button
                onClick={() => handleStatusChange('Active')}
                className="btn-primary"
              >
                Activate Loan
              </button>
            )}
            {loan.status === 'Active' && (
              <button
                onClick={() => handleStatusChange('Closed')}
                className="btn-primary"
              >
                Close Loan
              </button>
            )}
            {loan.status === 'Overdue' && (
              <button
                onClick={() => handleStatusChange('Active')}
                className="btn-primary"
              >
                Mark as Active
              </button>
            )}
            
            {/* Payment Button */}
            {(loan.status === 'Active' || loan.status === 'Overdue') && (
              <button
                onClick={() => setShowPaymentForm(!showPaymentForm)}
                className="btn-secondary"
              >
                {showPaymentForm ? 'Cancel Payment' : 'Record Payment'}
              </button>
            )}
            
            {/* Export Buttons */}
            <button
              onClick={handleExportExcel}
              className="btn-outline"
            >
              Export to Excel
            </button>
            <button
              onClick={handleExportPDF}
              className="btn-outline"
            >
              Export to PDF
            </button>
          </div>

          {/* Payment Form */}
          {showPaymentForm && (
            <div className="mt-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
              <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">
                Record Payment
              </h3>
              
              {paymentSuccess && (
                <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                  Payment recorded successfully!
                </div>
              )}
              
              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              )}
              
              <Formik
                initialValues={{
                  amount: loan.fixedInstallment,
                  type: 'regular' as 'regular' | 'lump_sum',
                  notes: ''
                }}
                validationSchema={PaymentSchema}
                onSubmit={handlePayment}
              >
                {({ errors, touched, values }) => (
                  <Form>
                    <div className="grid grid-cols-6 gap-6">
                      <div className="col-span-6 sm:col-span-3">
                        <label htmlFor="amount" className="label">
                          Payment Amount (PGK)
                        </label>
                        <Field
                          type="number"
                          name="amount"
                          id="amount"
                          className={`mt-1 input ${
                            errors.amount && touched.amount ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="amount"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3">
                        <label htmlFor="type" className="label">
                          Payment Type
                        </label>
                        <Field
                          as="select"
                          name="type"
                          id="type"
                          className={`mt-1 input ${
                            errors.type && touched.type ? 'border-red-500' : ''
                          }`}
                        >
                          <option value="regular">Regular Payment</option>
                          <option value="lump_sum">Lump Sum (Early Payoff)</option>
                        </Field>
                        <ErrorMessage
                          name="type"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                        {values.type === 'lump_sum' && (
                          <p className="mt-1 text-sm text-yellow-600">
                            Note: Lump sum payment will close the loan immediately.
                          </p>
                        )}
                      </div>

                      <div className="col-span-6">
                        <label htmlFor="notes" className="label">
                          Notes (Optional)
                        </label>
                        <Field
                          as="textarea"
                          name="notes"
                          id="notes"
                          rows={2}
                          className={`mt-1 input ${
                            errors.notes && touched.notes ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="notes"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowPaymentForm(false)}
                        className="btn-outline mr-3"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary"
                      >
                        Record Payment
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          )}

          {/* Amortization Schedule */}
          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Amortization Schedule
            </h3>
            <div className="flex flex-col">
              <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                  <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Week
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Opening Principal
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Interest
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Principal Payment
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Installment
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Closing Principal
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {loan.amortizationSchedule.map((entry, index) => {
                          // Determine if this payment has been made
                          const isPaid = index < loan.payments.length;
                          // Determine if this payment was missed
                          const isMissed = entry.missed;
                          // Determine if this is the next payment due
                          const isNextDue = index === loan.payments.length && !isMissed;
                          
                          return (
                            <tr key={entry.period} className={isMissed ? 'bg-red-50' : isPaid ? 'bg-green-50' : isNextDue ? 'bg-yellow-50' : ''}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {entry.period}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {entry.openingPrincipal.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {entry.interest.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {entry.principalPayment.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {entry.installment.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {entry.closingPrincipal.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                {isMissed ? (
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                    Missed
                                  </span>
                                ) : isPaid ? (
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                    Paid
                                  </span>
                                ) : isNextDue ? (
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                    Due Next
                                  </span>
                                ) : (
                                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                    Upcoming
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                {!isPaid && !isMissed && loan.status === 'Active' && (
                                  <button
                                    onClick={() => handleMarkMissed(entry.period)}
                                    className="text-red-600 hover:text-red-900"
                                  >
                                    Mark Missed
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Payment History */}
          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Payment History
            </h3>
            {loan.payments.length === 0 ? (
              <div className="bg-white shadow overflow-hidden sm:rounded-lg p-6 text-center text-gray-500">
                No payments have been made yet.
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
                  <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                    <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Date
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Amount
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Type
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Notes
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {loan.payments.map((payment) => (
                            <tr key={payment._id}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {formatDate(payment.date)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {payment.amount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {payment.type === 'regular' ? 'Regular Payment' : 'Lump Sum'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {payment.notes || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AdminLoanDetails;

