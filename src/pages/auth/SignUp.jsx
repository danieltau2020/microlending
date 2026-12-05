import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase.js';
import { Button, Input, Card } from '../../components/ui.jsx';
import { Wallet } from 'lucide-react';

export default function SignUp() {
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: data.email, password: data.password,
      options: { data: { full_name: data.full_name, business_name: data.business_name } }
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success('Check your email for a verification code.');
    nav('/verify-email', { state: { email: data.email } });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-white"><Wallet className="h-5 w-5" /></div>
          <div><div className="text-lg font-bold">Micro Lending</div><div className="text-xs text-slate-500">Start your 14-day free trial</div></div>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Full name" {...register('full_name', { required: 'Required' })} error={errors.full_name?.message} />
          <Input label="Business name" placeholder="e.g. Kundiawa Dinau" {...register('business_name', { required: 'Required' })} error={errors.business_name?.message} />
          <Input label="Email" type="email" {...register('email', { required: 'Required' })} error={errors.email?.message} />
          <Input label="Password" type="password" {...register('password', { required: 'Required', minLength: { value: 8, message: 'At least 8 characters' } })} error={errors.password?.message} />
          <Button type="submit" loading={loading} className="w-full">Create account</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account? <Link to="/signin" className="font-medium text-brand-600 hover:underline">Sign in</Link>
        </p>
      </Card>
    </div>
  );
}