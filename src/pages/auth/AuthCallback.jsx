import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import { Card, Button } from '../../components/ui.jsx';
import { AlertCircle } from 'lucide-react';

export default function AuthCallback() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check for error parameters in the URL hash or query string
    const hash = window.location.hash.substring(1);
    const hashParams = new URLSearchParams(hash);
    
    const errorCode = hashParams.get('error_code') || searchParams.get('error_code');
    const errorDesc = hashParams.get('error_description') || searchParams.get('error_description');

    if (errorCode) {
      // Handle specific errors
      if (errorCode === 'otp_expired') {
        setError('The verification link has expired. Please request a new one.');
      } else if (errorCode === 'access_denied') {
        setError('Access denied. The link may be invalid or expired.');
      } else {
        setError(errorDesc || 'Authentication failed. Please try again.');
      }
      return;
    }

    // No error — try to get the session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        nav('/app');
      } else {
        nav('/signin');
      }
    });
  }, [nav, searchParams]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <AlertCircle className="h-7 w-7 text-red-600" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Verification Failed</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <div className="mt-6 space-y-3">
            <Button className="w-full" onClick={() => nav('/signin')}>
              Go to Sign In
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => nav('/forgot-password')}>
              Resend Verification Email
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600"></div>
        <p className="mt-3 text-sm text-slate-600">Verifying your email...</p>
      </div>
    </div>
  );
}