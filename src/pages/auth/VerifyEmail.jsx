import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase.js';
import { Button, Input, Card } from '../../components/ui.jsx';
import { Mail, KeyRound, ArrowRight } from 'lucide-react';

export default function VerifyEmail() {
  const { state } = useLocation();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();
  const inputRef = useRef(null);

  useEffect(() => {
    // Auto-focus the input when component mounts
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const onSubmit = async ({ token }) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ 
        email: state?.email || '', 
        token: token.trim(), 
        type: 'email' 
      });
      
      if (error) {
        if (error.message.includes('expired')) {
          toast.error('Code has expired. Please request a new one.');
        } else if (error.message.includes('invalid')) {
          toast.error('Invalid code. Please check and try again.');
        } else {
          toast.error(error.message || 'Verification failed.');
        }
        return;
      }
      
      toast.success('Email verified! Redirecting...');
      nav('/app');
    } catch (err) {
      toast.error('An unexpected error occurred.');
    }
    setLoading(false);
  };

  const handleResend = async () => {
    if (!state?.email) {
      toast.error('No email address found. Please sign up again.');
      return;
    }
    
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: state.email
      });
      
      if (error) {
        toast.error(error.message || 'Failed to resend code.');
        return;
      }
      
      toast.success('New code sent! Check your email.');
    } catch (err) {
      toast.error('Failed to resend code.');
    }
    setResending(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
      <Card className="w-full max-w-md">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-100">
            <KeyRound className="h-8 w-8 text-brand-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Verify your email</h1>
          <p className="mt-2 text-sm text-slate-600">
            We've sent an 8-digit code to
          </p>
          <p className="mt-1 text-sm font-medium text-brand-600">
            {state?.email || 'your email address'}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Enter the 8-digit code
            </label>
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              placeholder="12345678"
              {...register('token', { 
                required: 'Code is required',
                minLength: { value: 8, message: 'Code must be 8 digits' },
                maxLength: { value: 8, message: 'Code must be 8 digits' },
                pattern: { value: /^[0-9]+$/, message: 'Code must contain only numbers' }
              })}
              className="w-full rounded-lg border-2 border-slate-200 bg-white px-4 py-3 text-center text-2xl font-mono font-bold tracking-widest text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              style={{ letterSpacing: '0.5em' }}
            />
            {errors.token && (
              <p className="mt-1 text-sm text-red-500">{errors.token.message}</p>
            )}
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Verify Email
          </Button>
        </form>

        <div className="mt-6 space-y-3">
          <div className="text-center">
            <button
              onClick={handleResend}
              disabled={resending}
              className="text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
            >
              {resending ? 'Sending...' : "Didn't receive the code? Resend"}
            </button>
          </div>
          
          <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            <strong>💡 Tip:</strong> Check your spam folder if you don't see the email within 2 minutes.
          </div>
        </div>

        <div className="mt-6 border-t border-slate-200 pt-4 text-center">
          <button
            onClick={() => nav('/signin')}
            className="text-sm text-slate-600 hover:text-brand-600"
          >
            ← Back to sign in
          </button>
        </div>
      </Card>
    </div>
  );
}