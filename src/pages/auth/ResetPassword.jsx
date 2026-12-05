import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../../lib/supabase.js';
import { Button, Input, Card } from '../../components/ui.jsx';

export default function ResetPassword() {
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  useEffect(() => {
    supabase.auth.onAuthStateChange((e) => {
      if (e === 'PASSWORD_RECOVERY') toast('Reset link confirmed. Set a new password below.');
    });
  }, []);

  const onSubmit = async ({ password }) => {
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error('Could not update password.');
    toast.success('Password updated.');
    nav('/signin');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <h1 className="text-xl font-semibold">Choose a new password</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input label="New password" type="password" {...register('password', { required: 'Required', minLength: 8 })} error={errors.password?.message} />
          <Button type="submit" loading={loading} className="w-full">Update password</Button>
        </form>
      </Card>
    </div>
  );
}