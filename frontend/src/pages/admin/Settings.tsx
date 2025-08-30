import React, { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../../hooks/useAuth';

// Validation schema for password change
const PasswordChangeSchema = Yup.object().shape({
  currentPassword: Yup.string()
    .required('Current password is required'),
  newPassword: Yup.string()
    .required('New password is required')
    .min(8, 'Password must be at least 8 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  confirmPassword: Yup.string()
    .required('Confirm password is required')
    .oneOf([Yup.ref('newPassword')], 'Passwords must match')
});

const AdminSettings: React.FC = () => {
  const { user } = useAuth();
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handlePasswordChange = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }, { resetForm }: { resetForm: () => void }) => {
    try {
      // This would typically call an API endpoint to change the password
      // For now, we'll just simulate a successful password change
      console.log('Password change values:', values);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setPasswordSuccess(true);
      setPasswordError(null);
      resetForm();
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setPasswordSuccess(false);
      }, 5000);
    } catch (err: any) {
      console.error('Error changing password:', err);
      setPasswordError('Failed to change password. Please try again.');
      setPasswordSuccess(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      
      <div className="mt-6">
        {/* Account Information */}
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Account Information
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Your personal details and account settings.
            </p>
          </div>
          <div className="border-t border-gray-200">
            <dl>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Full name</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  {user?.name}
                </dd>
              </div>
              <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Email address</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  {user?.email}
                </dd>
              </div>
              <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                <dt className="text-sm font-medium text-gray-500">Role</dt>
                <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                  Administrator
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Change Password */}
        <div className="mt-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
          <div className="md:grid md:grid-cols-3 md:gap-6">
            <div className="md:col-span-1">
              <h3 className="text-lg font-medium leading-6 text-gray-900">
                Change Password
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Update your password to maintain account security.
              </p>
            </div>
            <div className="mt-5 md:mt-0 md:col-span-2">
              {passwordSuccess && (
                <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
                  Password changed successfully!
                </div>
              )}
              
              {passwordError && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {passwordError}
                </div>
              )}
              
              <Formik
                initialValues={{
                  currentPassword: '',
                  newPassword: '',
                  confirmPassword: ''
                }}
                validationSchema={PasswordChangeSchema}
                onSubmit={handlePasswordChange}
              >
                {({ errors, touched }) => (
                  <Form>
                    <div className="grid grid-cols-6 gap-6">
                      <div className="col-span-6 sm:col-span-4">
                        <label htmlFor="currentPassword" className="label">
                          Current Password
                        </label>
                        <Field
                          type="password"
                          name="currentPassword"
                          id="currentPassword"
                          className={`mt-1 input ${
                            errors.currentPassword && touched.currentPassword ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="currentPassword"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-4">
                        <label htmlFor="newPassword" className="label">
                          New Password
                        </label>
                        <Field
                          type="password"
                          name="newPassword"
                          id="newPassword"
                          className={`mt-1 input ${
                            errors.newPassword && touched.newPassword ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="newPassword"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-4">
                        <label htmlFor="confirmPassword" className="label">
                          Confirm New Password
                        </label>
                        <Field
                          type="password"
                          name="confirmPassword"
                          id="confirmPassword"
                          className={`mt-1 input ${
                            errors.confirmPassword && touched.confirmPassword ? 'border-red-500' : ''
                          }`}
                        />
                        <ErrorMessage
                          name="confirmPassword"
                          component="div"
                          className="mt-1 text-sm text-red-600"
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <button
                        type="submit"
                        className="btn-primary"
                      >
                        Change Password
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="mt-6 bg-white shadow px-4 py-5 sm:rounded-lg sm:p-6">
          <div className="md:grid md:grid-cols-3 md:gap-6">
            <div className="md:col-span-1">
              <h3 className="text-lg font-medium leading-6 text-gray-900">
                System Settings
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Configure system-wide settings for the loan management platform.
              </p>
            </div>
            <div className="mt-5 md:mt-0 md:col-span-2">
              <div className="grid grid-cols-6 gap-6">
                <div className="col-span-6 sm:col-span-3">
                  <label htmlFor="defaultInterestRate" className="label">
                    Default Weekly Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    name="defaultInterestRate"
                    id="defaultInterestRate"
                    className="mt-1 input"
                    defaultValue="2.5"
                    step="0.1"
                  />
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label htmlFor="defaultCurrency" className="label">
                    Default Currency
                  </label>
                  <select
                    id="defaultCurrency"
                    name="defaultCurrency"
                    className="mt-1 input"
                    defaultValue="PGK"
                  >
                    <option value="PGK">Papua New Guinea Kina (PGK)</option>
                    <option value="USD">US Dollar (USD)</option>
                    <option value="AUD">Australian Dollar (AUD)</option>
                  </select>
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label htmlFor="lateFeePercentage" className="label">
                    Late Fee Percentage (%)
                  </label>
                  <input
                    type="number"
                    name="lateFeePercentage"
                    id="lateFeePercentage"
                    className="mt-1 input"
                    defaultValue="5"
                    step="0.1"
                  />
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label htmlFor="maxLoanTerm" className="label">
                    Maximum Loan Term (Weeks)
                  </label>
                  <input
                    type="number"
                    name="maxLoanTerm"
                    id="maxLoanTerm"
                    className="mt-1 input"
                    defaultValue="24"
                  />
                </div>

                <div className="col-span-6">
                  <label htmlFor="weeklyReportEmail" className="label">
                    Weekly Report Email
                  </label>
                  <input
                    type="email"
                    name="weeklyReportEmail"
                    id="weeklyReportEmail"
                    className="mt-1 input"
                    defaultValue="shacco21@gmail.com"
                  />
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => alert('Settings saved successfully!')}
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;

