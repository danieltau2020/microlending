import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase.js';
import { Button, Input, Card } from '../../components/ui.jsx';
import { Wallet } from 'lucide-react';

export default function SignIn() {
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  // Helper to safely extract error message as string
  const getErrorMessage = (error) => {
    if (!error) return 'An unexpected error occurred.';
    if (typeof error.message === 'string') return error.message;
    if (typeof error === 'string') return error;
    if (error.error_description) return error.error_description;
    if (error.error?.message) return String(error.error.message);
    if (error.msg) return String(error.msg);
    try {
      const str = JSON.stringify(error);
      return str.replace(/[{}"\\]/g, '').trim() || 'An error occurred.';
    } catch {
      return 'An error occurred.';
    }
  };

  const onSubmit = async (data) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ 
      email: data.email, 
      password: data.password 
    });
    setLoading(false);
    
    if (error) {
      const msg = getErrorMessage(error).toLowerCase();
      
      if (msg.includes('invalid login credentials') || msg.includes('invalid email or password')) {
        toast.error('Invalid email or password. Please check and try again.', { duration: 4000 });
      } else if (msg.includes('email not confirmed') || msg.includes('not been confirmed')) {
        toast.error(
          'Please verify your email first. Check your inbox for the 8-digit code.',
          { duration: 5000, icon: '📧' }
        );
        setTimeout(() => {
          nav('/verify-email', { state: { email: data.email } });
        }, 1500);
      } else if (msg.includes('too many requests') || msg.includes('rate limit')) {
        toast.error('Too many login attempts. Please wait a minute and try again.', { duration: 5000 });
      } else {
        toast.error(getErrorMessage(error) || 'Could not sign in. Please try again.', { duration: 4000 });
      }
      return;
    }
    
    toast.success('Welcome back!');
    nav('/app');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-white">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold">Micro Lending</div>
            <div className="text-xs text-slate-500">Dinau Business Manager</div>
          </div>
        </div>
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-slate-500">Welcome back to your lending dashboard.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input label="Email" type="email" placeholder="you@example.com"
            {...register('email', { required: 'Email is required' })} error={errors.email?.message} />
          <Input label="Password" type="password" placeholder="••••••••"
            {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'At least 8 characters' } })}
            error={errors.password?.message} />
          <div className="flex items-center justify-between text-sm">
            <Link to="/forgot-password" className="text-brand-600 hover:underline">Forgot password?</Link>
          </div>
          <Button type="submit" loading={loading} className="w-full">Sign in</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          New here? <Link to="/signup" className="font-medium text-brand-600 hover:underline">Start a free 14-day trial</Link>
        </p>
      </Card>
    </div>
  );
}