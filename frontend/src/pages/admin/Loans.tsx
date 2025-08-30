import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminLoans, updateLoan } from '../../services/loanService';
import { Loan } from '../../types';

const AdminLoans: React.FC = () => {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        setLoading(true);
        const response = await getAdminLoans({
          status: statusFilter || undefined
        });
        setLoans(response.data.loans);
      } catch (err: any) {
        console.error('Error fetching loans:', err);
        setError(err.response?.data?.message || 'Failed to load loans');
      } finally {
        setLoading(false);
      }
    };

    fetchLoans();
  }, [statusFilter]);

  const handleStatusChange = async (loanId: string, newStatus: string) => {
    try {
      await updateLoan(loanId, { status: newStatus });
      
      // Update the loan in the local state
      setLoans(loans.map(loan => 
        loan._id === loanId ? { ...loan, status: newStatus as any } : loan
      ));
    } catch (err: any) {
      console.error('Error updating loan status:', err);
      setError(err.response?.data?.message || 'Failed to update loan status');
    }
  };

  // Filter loans based on search term
  const filteredLoans = loans.filter(loan => {
    const customerId = typeof loan.customerId === 'string' 
      ? loan.customerId 
      : loan.customerId.name;
    
    return customerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
           loan._id.toLowerCase().includes(searchTerm.toLowerCase());
  });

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
        <h1 className="text-2xl font-semibold text-gray-900">Loans</h1>
        <Link
          to="/admin/customers"
          className="btn-primary"
        >
          Create New Loan
        </Link>
      </div>
      
      {error && (
        <div className="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
      
      <div className="mt-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
        <div className="md:flex md:items-center md:justify-between">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-medium leading-6 text-gray-900">
              Loan Management
            </h2>
          </div>
          <div className="mt-4 flex md:mt-0 md:ml-4">
            <div className="flex space-x-4">
              <div>
                <label htmlFor="statusFilter" className="sr-only">
                  Filter by Status
                </label>
                <select
                  id="statusFilter"
                  name="statusFilter"
                  className="input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Active">Active</option>
                  <option value="Closed">Closed</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
              <div>
                <label htmlFor="search" className="sr-only">
                  Search
                </label>
                <input
                  type="text"
                  name="search"
                  id="search"
                  className="input"
                  placeholder="Search by customer or ID"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-6">
          {loading ? (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : filteredLoans.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No loans found matching your criteria.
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
                            Customer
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
                        {filteredLoans.map((loan) => (
                          <tr key={loan._id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {loan._id.substring(0, 8)}...
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {typeof loan.customerId === 'string' ? (
                                loan.customerId
                              ) : (
                                <Link
                                  to={`/admin/customers/${loan.customerId._id}`}
                                  className="text-primary-600 hover:text-primary-900"
                                >
                                  {loan.customerId.name}
                                </Link>
                              )}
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
                              <div className="flex space-x-2">
                                <Link
                                  to={`/admin/loans/${loan._id}`}
                                  className="text-primary-600 hover:text-primary-900"
                                >
                                  View
                                </Link>
                                {loan.status === 'Pending' && (
                                  <button
                                    onClick={() => handleStatusChange(loan._id, 'Approved')}
                                    className="text-green-600 hover:text-green-900"
                                  >
                                    Approve
                                  </button>
                                )}
                                {loan.status === 'Approved' && (
                                  <button
                                    onClick={() => handleStatusChange(loan._id, 'Active')}
                                    className="text-blue-600 hover:text-blue-900"
                                  >
                                    Activate
                                  </button>
                                )}
                              </div>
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
    </div>
  );
};

export default AdminLoans;

