import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { applyForLoan } from '../../services/loanService';

// Validation schema
const LoanApplicationSchema = Yup.object().shape({
  loanAmount: Yup.number()
    .required('Loan amount is required')
    .positive('Loan amount must be positive')
    .min(100, 'Minimum loan amount is PGK 100'),
  termWeeks: Yup.number()
    .required('Term is required')
    .integer('Term must be a whole number')
    .min(1, 'Minimum term is 1 week')
    .max(24, 'Maximum term is 24 weeks'),
  purpose: Yup.string()
    .max(200, 'Purpose cannot exceed 200 characters')
});

const ApplyLoan: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (values: {
    loanAmount: number;
    termWeeks: number;
    purpose?: string;
  }) => {
    try {
      setIsSubmitting(true);
      setError(null);
      
      await applyForLoan(values);
      setSuccess(true);
      
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err: any) {
      console.error('Error applying for loan:', err);
      setError(err.response?.data?.message || 'Failed to submit loan application');
      setSuccess(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">Apply for a Loan</h1>
      
      <div className="mt-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
        {success ? (
          <div className="p-4 bg-green-100 border border-green-400 text-green-700 rounded mb-4">
            <p className="font-medium">Loan application submitted successfully!</p>
            <p className="text-sm mt-1">
              Your application is being reviewed. You will be redirected to the dashboard.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}

            <div className="md:grid md:grid-cols-3 md:gap-6">
              <div className="md:col-span-1">
                <h3 className="text-lg font-medium leading-6 text-gray-900">Loan Details</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Please provide the details for your loan application.
                </p>
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-100 rounded-md">
                  <h4 className="text-sm font-medium text-yellow-800">Important Information</h4>
                  <ul className="mt-2 text-xs text-yellow-700 list-disc list-inside">
                    <li>Maximum loan term is 24 weeks</li>
                    <li>Weekly interest rate applies</li>
                    <li>Late payments incur a 5% fee</li>
                    <li>Applications are reviewed within 24-48 hours</li>
                  </ul>
                </div>
              </div>
              <div className="mt-5 md:mt-0 md:col-span-2">
                <Formik
                  initialValues={{
                    loanAmount: 1000,
                    termWeeks: 12,
                    purpose: ''
                  }}
                  validationSchema={LoanApplicationSchema}
                  onSubmit={handleSubmit}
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

                        <div className="col-span-6">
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
                                <p className="font-medium">2.5%</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Estimated Weekly Payment:</p>
                                <p className="font-medium">
                                  PGK {(values.loanAmount / values.termWeeks * 1.025).toFixed(2)}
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
                          onClick={() => navigate('/dashboard')}
                          className="btn-outline mr-3"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="btn-primary"
                        >
                          {isSubmitting ? 'Submitting...' : 'Submit Application'}
                        </button>
                      </div>
                    </Form>
                  )}
                </Formik>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ApplyLoan;

