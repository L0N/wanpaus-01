import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const CustomerLoginVerify: React.FC = () => {
  const { verifyLoginLink, error } = useAuth();
  const [searchParams] = useSearchParams();
  const [isVerifying, setIsVerifying] = useState(true);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const token = searchParams.get('token');
        const email = searchParams.get('email');

        if (!token || !email) {
          setVerificationError('Invalid login link. Missing token or email.');
          setIsVerifying(false);
          return;
        }

        await verifyLoginLink(token, email);
        navigate('/dashboard');
      } catch (error: any) {
        console.error('Verification error:', error);
        setVerificationError(
          error.response?.data?.message || 'Invalid or expired login link'
        );
        setIsVerifying(false);
      }
    };

    verifyToken();
  }, [searchParams, verifyLoginLink, navigate]);

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold mb-6">Verifying Login</h2>

      {isVerifying ? (
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
          <p>Verifying your login link...</p>
        </div>
      ) : (
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          <p className="font-medium">Verification Failed</p>
          <p className="mt-2">{verificationError || error}</p>
          <div className="mt-4">
            <a
              href="/login"
              className="btn-primary inline-block"
            >
              Request New Login Link
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerLoginVerify;

