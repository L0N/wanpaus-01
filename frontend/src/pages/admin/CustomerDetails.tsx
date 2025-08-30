import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { getCustomerById, updateCustomer } from '../../services/customerService';
import { getAdminLoans, createLoan } from '../../services/loanService';
import { Customer, Loan } from '../../types';

// Validation schema for customer update
const CustomerUpdateSchema = Yup.object().shape({
  name: Yup.string()
    .required('Name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name cannot exceed 50 characters'),
  phone: Yup.string()
    .required('Phone number is required')
    .matches(/^[0-9+\s()-]{7,15}$/, 'Invalid phone number format')
});

// Validation schema for new loan
const LoanSchema = Yup.object().shape({
  loanAmount: Yup.number()
    .required('Loan amount is required')
    .positive('Loan amount must be positive')
    .min(100, 'Minimum loan amount is PGK 100'),
  weeklyInterestRate: Yup.number()
    .required('Interest rate is required')
    .positive('Interest rate must be positive')
    .max(10, 'Maximum interest rate is 10%'),
  termWeeks: Yup.number()
    .required('Term is required')
    .integer('Term must be a whole number')
    .min(1, 'Minimum term is 1 week')
    .max(24, 'Maximum term is 24 weeks'),
  purpose: Yup.string()
    .max(200, 'Purpose cannot exceed 200 characters')
});

const AdminCustomerDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showLoanForm, setShowLoanForm] = useState(searchParams.get('action') === 'create-loan');
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [loanSuccess, setLoanSuccess] = useState(false);

  useEffect(() => {
    const fetchCustomerAndLoans = async () => {
      try {
        setLoading(true);
        if (!id) return;
        
        // Fetch customer details
        const customerResponse = await getCustomerById(id);
        setCustomer(customerResponse.data.customer);
        
        // Fetch customer's loans
        const loansResponse = await getAdminLoans({ customerId: id });
        setLoans(loansResponse.data.loans);
      } catch (err: any) {
        console.error('Error fetching customer details:', err);
        setError(err.response?.data?.message || 'Failed to load customer details');
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerAndLoans();
  }, [id]);

  const handleUpdateCustomer = async (values: {
    name: string;
    phone: string;
  }) => {
    try {
      if (!id) return;
      
      const response = await updateCustomer(id, values);
      setCustomer(response.data.customer);
      
      setUpdateSuccess(true);
      
      // Hide form and clear success message after 3 seconds
      setTimeout(() => {
        setShowEditForm(false);
        setUpdateSuccess(false);
      }, 3000);
    } catch (err: any) {
      console.error('Error updating customer:', err);
      setError(err.response?.data?.message || 'Failed to update customer');
    }
  };

  const handleCreateLoan = async (values: {
    loanAmount: number;
    weeklyInterestRate: number;
    termWeeks: number;
    purpose?: string;
  }) => {
    try {
      if (!id) return;
      
      // Convert interest rate from percentage to decimal
      const loanData = {
        ...values,
        customerId: id,
        weeklyInterestRate: values.weeklyInterestRate / 100
      };
      
      const response = await createLoan(loanData);
      
      // Add the new loan to the list
      setLoans([...loans, response.data.loan]);
      
      setLoanSuccess(true);
      
      // Hide form and clear success message after 3 seconds
      setTimeout(() => {
        setShowLoanForm(false);
        setLoanSuccess(false);
        
        // Navigate to the new loan details page
        navigate(`/admin/loans/${response.data.loan._id}`);
      }, 2000);
    } catch (err: any) {
      console.error('Error creating loan:', err);
      setError(err.response?.data?.message || 'Failed to create loan');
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
        <h1 className="text-2xl font-semibold text-gray-900">Customer Details</h1>
        <button
          onClick={() => navigate('/admin/customers')}
          className="btn-outline"
        >
          Back to Customers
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
      ) : customer ? (
        <div className="mt-6">
          {/* Customer Information Card */}
          <div className="bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
              <div>
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  {customer.name}
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  Customer ID: {customer.id}
                </p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowEditForm(!showEditForm)}
                  className="btn-outline"
                >
                  {showEditForm ? 'Cancel Edit' : 'Edit Customer'}
                </button>
                <button
                  onClick={() => setShowLoanForm(!showLoanForm)}
                  className="btn-primary"
                >
                  {showLoanForm ? 'Cancel' : 'Create Loan'}
                </button>
              </div>
            </div>
            
            {updateSuccess && (
              <div className="mx-4 mt-2 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                Customer information updated successfully!
              </div>
            )}
            
            {!showEditForm ? (
              <div className="border-t border-gray-200">
                <dl>
                  <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                    <dt className="text-sm font-medium text-gray-500">Full name</dt>
                    <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                      {customer.name}
                    </dd>
                  </div>
                  <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                    <dt className="text-sm font-medium text-gray-500">Email address</dt>
                    <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                      {customer.email}
                    </dd>
                  </div>
                  <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                    <dt className="text-sm font-medium text-gray-500">Phone number</dt>
                    <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                      {(customer as any).phone || 'Not provided'}
                    </dd>
                  </div>
                  <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                    <dt className="text-sm font-medium text-gray-500">Total loans</dt>
                    <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                      {loans.length}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div className="border-t border-gray-200 px-4 py-5">
                <Formik
                  initialValues={{
                    name: customer.name,
                    phone: (customer as any).phone || ''
                  }}
                  validationSchema={CustomerUpdateSchema}
                  onSubmit={handleUpdateCustomer}
                >
                  {({ errors, touched }) => (
                    <Form>
                      <div className="grid grid-cols-6 gap-6">
                        <div className="col-span-6 sm:col-span-3">
                          <label htmlFor="name" className="label">
                            Full Name
                          </label>
                          <Field
                            type="text"
                            name="name"
                            id="name"
                            className={`mt-1 input ${
                              errors.name && touched.name ? 'border-red-500' : ''
                            }`}
                          />
                          <ErrorMessage
                            name="name"
                            component="div"
                            className="mt-1 text-sm text-red-600"
                          />
                        </div>

                        <div className="col-span-6 sm:col-span-3">
                          <label htmlFor="phone" className="label">
                            Phone Number
                          </label>
                          <Field
                            type="text"
                            name="phone"
                            id="phone"
                            className={`mt-1 input ${
                              errors.phone && touched.phone ? 'border-red-500' : ''
                            }`}
                          />
                          <ErrorMessage
                            name="phone"
                            component="div"
                            className="mt-1 text-sm text-red-600"
                          />
                        </div>
                      </div>

                      <div className="mt-6 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setShowEditForm(false)}
                          className="btn-outline mr-3"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn-primary"
                        >
                          Save Changes
                        </button>
                      </div>
                    </Form>
                  )}
                </Formik>
              </div>
            )}
          </div>

          {/* Create Loan Form */}
          {showLoanForm && (
            <div className="mt-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Create New Loan for {customer.name}
              </h2>
              
              {loanSuccess && (
                <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                  Loan created successfully! Redirecting to loan details...
                </div>
              )}
              
              <Formik
                initialValues={{
                  loanAmount: 1000,
                  weeklyInterestRate: 2.5,
                  termWeeks: 12,
                  purpose: ''
                }}
                validationSchema={LoanSchema}
                onSubmit={handleCreateLoan}
              >
                {({ errors, touched, values }) => (
                  <Form>
                    <div className="grid grid-cols-6 gap-6">
                      <div className="col-span-6 sm:col-span-3">
                        <label htmlFor="loanAmount" className="label">
                          Loan Amount (PGK)
                        </label>
                        <Field
                          type="number"
                          name="loanAmount"
                          id="loanAmount"
                          className={`mt-1 input ${
                            errors.loanAmount && touched.loanAmount ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="loanAmount"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3">
                        <label htmlFor="weeklyInterestRate" className="label">
                          Weekly Interest Rate (%)
                        </label>
                        <Field
                          type="number"
                          name="weeklyInterestRate"
                          id="weeklyInterestRate"
                          step="0.1"
                          className={`mt-1 input ${
                            errors.weeklyInterestRate && touched.weeklyInterestRate ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="weeklyInterestRate"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3">
                        <label htmlFor="termWeeks" className="label">
                          Term (Weeks)
                        </label>
                        <Field
                          type="number"
                          name="termWeeks"
                          id="termWeeks"
                          className={`mt-1 input ${
                            errors.termWeeks && touched.termWeeks ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="termWeeks"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3">
                        <label htmlFor="purpose" className="label">
                          Purpose (Optional)
                        </label>
                        <Field
                          as="textarea"
                          name="purpose"
                          id="purpose"
                          rows={3}
                          className={`mt-1 input ${
                            errors.purpose && touched.purpose ? 'border-red-500' : ''
                          }`}
                          placeholder="Briefly describe the purpose of this loan"
                        />
                        <ErrorMessage
                          name="purpose"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      {/* Loan Summary */}
                      <div className="col-span-6">
                        <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
                          <h4 className="text-sm font-medium text-gray-800">Loan Summary</h4>
                          <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-gray-500">Loan Amount:</p>
                              <p className="font-medium">PGK {values.loanAmount.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Term:</p>
                              <p className="font-medium">{values.termWeeks} weeks</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Weekly Interest Rate:</p>
                              <p className="font-medium">{values.weeklyInterestRate}%</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Estimated Weekly Payment:</p>
                              <p className="font-medium">
                                PGK {(values.loanAmount / values.termWeeks * (1 + values.weeklyInterestRate / 100)).toFixed(2)}
                              </p>
                              <p className="text-xs text-gray-400">(Approximate calculation)</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowLoanForm(false)}
                        className="btn-outline mr-3"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary"
                      >
                        Create Loan
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          )}

          {/* Customer Loans */}
          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Loans
            </h3>
            {loans.length === 0 ? (
              <div className="bg-white shadow overflow-hidden sm:rounded-lg p-6 text-center text-gray-500">
                This customer has no loans yet.
                <div className="mt-4">
                  <button
                    onClick={() => setShowLoanForm(true)}
                    className="btn-primary"
                  >
                    Create First Loan
                  </button>
                </div>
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
                              Loan ID
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Amount
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Term
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Status
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Created
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {loans.map((loan) => (
                            <tr key={loan._id}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {loan._id.substring(0, 8)}...
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                PGK {loan.loanAmount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {loan.termWeeks} weeks
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(loan.status)}`}>
                                  {loan.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {formatDate(loan.createdAt)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <Link
                                  to={`/admin/loans/${loan._id}`}
                                  className="text-primary-600 hover:text-primary-900"
                                >
                                  View Details
                                </Link>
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

          {/* Customer Actions */}
          <div className="mt-8 bg-white shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Customer Actions
              </h3>
            </div>
            <div className="border-t border-gray-200 px-4 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  onClick={() => {
                    // Generate login link
                    alert(`Login link generated for ${customer.email}`);
                  }}
                  className="btn-primary"
                >
                  Generate Login Link
                </button>
                <button
                  onClick={() => {
                    // View audit trail
                    alert('Audit trail feature coming soon');
                  }}
                  className="btn-outline"
                >
                  View Audit Trail
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AdminCustomerDetails;

