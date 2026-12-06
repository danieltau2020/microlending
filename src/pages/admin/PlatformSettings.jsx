import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, Button, Input, Spinner } from '../../components/ui.jsx';
import { supabase } from '../../lib/supabase.js';
import { checkIsPlatformAdmin, fetchBankDetails } from '../../lib/billing.js';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Building2 } from 'lucide-react';
import { friendlyError } from '@/lib/errors.js';

export default function PlatformSettings() {
  const [isAdmin, setIsAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    (async () => {
      const admin = await checkIsPlatformAdmin();
      setIsAdmin(admin);
      if (admin) {
        const data = await fetchBankDetails();
        reset(data);
      }
      setLoading(false);
    })();
  }, [reset]);

  if (loading) return <Spinner />;
  if (isAdmin === false) return <Navigate to="/app" replace />;

  const onSubmit = async (data) => {
    const { error } = await supabase.from('platform_settings').update(data).eq('id', 1);
    if (error) return toast.error(friendlyError($1));
    toast.success('Platform settings saved.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-white"><Building2 className="h-5 w-5" /></div>
        <div>
          <h1 className="text-2xl font-bold">Platform Settings</h1>
          <p className="text-sm text-slate-500">Your bank account details shown to subscribers.</p>
        </div>
      </div>
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
          <h3 className="md:col-span-2 font-semibold">BSP Account</h3>
          <Input label="Bank name" {...register('bsp_bank_name')} />
          <Input label="Account name" {...register('bsp_account_name')} />
          <Input label="Account number" {...register('bsp_account_number')} />
          <Input label="Branch Code / BSB" {...register('bsp_branch')} placeholder="e.g. 303" />

          <h3 className="md:col-span-2 mt-4 font-semibold">Credit Bank Account</h3>
          <Input label="Bank name" {...register('credit_bank_name')} />
          <Input label="Account name" {...register('credit_account_name')} />
          <Input label="Account number" {...register('credit_account_number')} />
          <Input label="Branch Code / BSB" {...register('credit_branch')} placeholder="e.g. 001" />

          <h3 className="md:col-span-2 mt-4 font-semibold">Support</h3>
          <Input label="Support email" {...register('support_email')} />
          <Input label="Support phone" {...register('support_phone')} />

          <div className="md:col-span-2 flex justify-end"><Button type="submit">Save</Button></div>
        </form>
      </Card>
    </div>
  );
}