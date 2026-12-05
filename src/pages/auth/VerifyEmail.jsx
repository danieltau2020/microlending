import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase.js';
import { Button, Input, Card } from '../../components/ui.jsx';

export default function VerifyEmail() {
  const { state } = useLocation();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async ({ token }) => {
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email: state?.email || '', token, type: 'email' });
    setLoading(false);
    if (error) return toast.error('Invalid or expired code.');
    toast.success('Email verified!');
    nav('/app');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <h1 className="text-xl font-semibold">Verify your email</h1>
        <p className="mt-1 text-sm text-slate-500">Enter the code we sent to {state?.email}.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input label="Verification code" placeholder="12345678" {...register('token', { required: 'Required', minLength: 6, maxLength: 8 })} error={errors.token?.message} />
          <Button type="submit" loading={loading} className="w-full">Verify</Button>
        </form>
      </Card>
    </div>
  );
}