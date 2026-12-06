import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase.js';
import { Button, Input, Card } from '../../components/ui.jsx';
import { Wallet, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function SignUp() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState('');
  const nav = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  // Helper to safely extract error message as string
  const getErrorMessage = (error) => {
    if (!error) return 'An unexpected error occurred.';
    
    // If error.message is already a string, use it
    if (typeof error.message === 'string') {
      return error.message;
    }
    
    // If error itself is a string
    if (typeof error === 'string') {
      return error;
    }
    
    // If error has nested properties
    if (error.error_description) {
      return error.error_description;
    }
    
    if (error.error?.message) {
      return String(error.error.message);
    }
    
    if (error.msg) {
      return String(error.msg);
    }
    
    // Last resort: stringify and clean up
    try {
      const str = JSON.stringify(error);
      // Remove curly braces and quotes for readability
      return str.replace(/[{}"\\]/g, '').trim() || 'An error occurred. Please try again.';
    } catch {
      return 'An error occurred. Please try again.';
    }
  };

  const onSubmit = async (data) => {
    setLoading(true);
    
    const { data: result, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { 
        data: { 
          full_name: data.full_name, 
          business_name: data.business_name 
        } 
      }
    });
    
    setLoading(false);
    
    if (error) {
      const msg = getErrorMessage(error).toLowerCase();
      
      if (msg.includes('already registered') || msg.includes('already been registered')) {
        toast.error(
          'This email is already registered. Please sign in instead, or use a different email.',
          { duration: 5000, icon: '⚠️' }
        );
      } else if (msg.includes('password should be at least')) {
        toast.error('Password must be at least 8 characters long.', { duration: 4000 });
      } else if (msg.includes('invalid email')) {
        toast.error('Please enter a valid email address.', { duration: 4000 });
      } else if (msg.includes('rate limit')) {
        toast.error('Too many signup attempts. Please wait a few minutes and try again.', { duration: 5000 });
      } else if (msg.includes('duplicate') || msg.includes('exists')) {
        toast.error(
          'This email is already registered. Please sign in instead.',
          { duration: 5000, icon: '📧' }
        );
      } else {
        toast.error(msg || 'Could not create account. Please try again.', { duration: 4000 });
      }
      return;
    }
    
    // Success — show friendly confirmation
    setEmail(data.email);
    setSuccess(true);
    toast.success('Account created! Check your email for the verification code.', {
      icon: '✉️',
      duration: 4000
    });
    
    // Navigate to verification page after a short delay
    setTimeout(() => {
      nav('/verify-email', { state: { email: data.email } });
    }, 1500);
  };

  // Success state
  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
        <Card className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Check your email!</h1>
          <p className="mt-2 text-sm text-slate-600">
            We've sent an 8-digit verification code to
          </p>
          <p className="mt-1 text-sm font-semibold text-brand-600">{email}</p>
          <p className="mt-4 text-sm text-slate-500">
            Enter the code on the next screen to activate your 14-day free trial.
          </p>
          <div className="mt-6">
            <Button className="w-full" onClick={() => nav('/verify-email', { state: { email } })}>
              Go to Verification
            </Button>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Didn't get the email? Check your spam folder.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-white">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold">Micro Lending</div>
            <div className="text-xs text-slate-500">Start your 14-day free trial</div>
          </div>
        </div>
        
        <h1 className="text-xl font-semibold">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Set up your dinau business in under 2 minutes.
        </p>
        
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input 
            label="Full name" 
            placeholder="e.g. Daniel Tau"
            {...register('full_name', { required: 'Full name is required' })} 
            error={errors.full_name?.message} 
          />
          <Input 
            label="Business name" 
            placeholder="e.g. Kundiawa Dinau" 
            {...register('business_name', { required: 'Business name is required' })} 
            error={errors.business_name?.message} 
          />
          <Input 
            label="Email" 
            type="email" 
            placeholder="you@example.com"
            {...register('email', { 
              required: 'Email is required',
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' }
            })} 
            error={errors.email?.message} 
          />
          <Input 
            label="Password" 
            type="password" 
            placeholder="At least 8 characters"
            {...register('password', { 
              required: 'Password is required', 
              minLength: { value: 8, message: 'At least 8 characters' } 
            })} 
            error={errors.password?.message} 
          />
          
          <Button type="submit" loading={loading} className="w-full">
            Create account
          </Button>
        </form>
        
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/signin" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}