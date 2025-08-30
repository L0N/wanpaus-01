import React, { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../../hooks/useAuth';

// Validation schema
const LoginRequestSchema = Yup.object().shape({
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required')
});

const CustomerLoginRequest: React.FC = () => {
  const { requestLoginLink, error } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (values: { email: string }) => {
    try {
      setIsSubmitting(true);
      await requestLoginLink(values.email);
      setSuccess(true);
    } catch (error) {
      console.error('Request login link error:', error);
      setSuccess(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-center text-2xl font-bold mb-6">Customer Login</h2>

      {success ? (
        <div className="p-4 bg-green-100 border border-green-400 text-green-700 rounded mb-4">
          <p className="font-medium">Login link sent!</p>
          <p className="text-sm mt-1">
            Please check your email for a one-time login link. The link will be valid for 1 hour.
          </p>
        </div>
      ) : (
        <>
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <p className="mb-4 text-gray-600">
            Enter your email address below to receive a one-time login link.
          </p>

          <Formik
            initialValues={{ email: '' }}
            validationSchema={LoginRequestSchema}
            onSubmit={handleSubmit}
          >
            {({ errors, touched }) => (
              <Form className="space-y-6">
                <div>
                  <label htmlFor="email" className="label">
                    Email address
                  </label>
                  <div className="mt-1">
                    <Field
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      className={`input ${
                        errors.email && touched.email ? 'border-red-500' : ''
                      }`}
                    />
                    <ErrorMessage
                      name="email"
                      component="div"
                      className="mt-1 text-sm text-red-600"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary w-full"
                  >
                    {isSubmitting ? 'Sending...' : 'Send Login Link'}
                  </button>
                </div>
              </Form>
            )}
          </Formik>

          <div className="mt-4 text-center">
            <a
              href="/admin/login"
              className="text-sm text-primary-600 hover:text-primary-500"
            >
              Admin Login
            </a>
          </div>
        </>
      )}
    </div>
  );
};

export default CustomerLoginRequest;

