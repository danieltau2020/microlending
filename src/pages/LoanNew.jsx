import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Card, Button, Input, Select, Textarea } from '../components/ui.jsx';
import { kina } from '../lib/format.js';
import { addDays, format, parseISO } from 'date-fns';
import { friendlyError } from '@/lib/errors.js';

export default function LoanNew() {
  const { org, settings } = useOrg();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      customer_id: params.get('customer') || '',
      principal: '', interest_rate: settings?.default_interest_rate || 20,
      interest_type: 'flat', term_days: settings?.default_loan_term_days || 14,
      disbursement_date: format(new Date(), 'yyyy-MM-dd'), collateral_notes: ''
    }
  });

  const principal = Number(watch('principal') || 0);
  const rate = Number(watch('interest_rate') || 0);
  const interest = principal * rate / 100;
  const total = principal + interest;

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('customers').select('id, full_name, trust_tier').eq('org_id', org.id).order('full_name');
      setCustomers(data || []);
    })();
  }, [org]);

  useEffect(() => {
    const d = watch('disbursement_date');
    const t = Number(watch('term_days') || 0);
    if (d && t) setPreview(format(addDays(parseISO(d), t), 'yyyy-MM-dd'));
  }, [watch('disbursement_date'), watch('term_days')]);

  const onSubmit = async (data) => {
    setLoading(true);
    const loan_number = 'LN-' + Date.now().toString().slice(-6);
    const { data: newLoan, error } = await supabase.from('loans').insert({
      org_id: org.id, customer_id: data.customer_id, loan_number,
      principal, interest_rate: rate, interest_type: data.interest_type,
      term_days: Number(data.term_days), disbursement_date: null,
      due_date: preview, total_due: total, total_paid: 0, balance: total,
      status: 'pending', collateral_notes: data.collateral_notes,
      created_by: (await supabase.auth.getUser()).data.user?.id
    }).select().single();

    if (error) { setLoading(false); return toast.error(friendlyError($1)); }
    setLoading(false);
    toast.success('Loan created. Record disbursement to activate.');
    nav(`/app/loans/${newLoan.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">New Loan</h1>
        <p className="text-sm text-slate-500">Capture loan details. Disbursement will be recorded via bank transfer.</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Select label="Borrower" {...register('customer_id', { required: 'Required' })} error={errors.customer_id?.message}>
              <option value="">Select customer…</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.trust_tier})</option>)}
            </Select>
          </div>
          <Input label="Principal (PGK)" type="number" step="0.01" {...register('principal', { required: 'Required', min: 1 })} error={errors.principal?.message} />
          <Input label="Interest rate (%)" type="number" step="0.01" {...register('interest_rate', { required: 'Required' })} error={errors.interest_rate?.message} />
          <Select label="Interest type" {...register('interest_type')}>
            <option value="flat">Flat</option><option value="reducing">Reducing balance</option>
          </Select>
          <Input label="Term (days)" type="number" {...register('term_days', { required: 'Required' })} error={errors.term_days?.message} />
          <Input label="Start date (for due date calc)" type="date" {...register('disbursement_date', { required: 'Required' })} />
          <div>
            <div className="mb-1 block text-sm font-medium text-slate-700">Due date</div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">{preview || '—'}</div>
          </div>
          <div className="md:col-span-2"><Textarea label="Collateral / promissory note notes" {...register('collateral_notes')} /></div>

          <div className="md:col-span-2 rounded-lg bg-brand-50 p-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div><div className="text-xs text-slate-500">Principal</div><div className="font-bold">{kina(principal)}</div></div>
              <div><div className="text-xs text-slate-500">Interest ({rate}%)</div><div className="font-bold">{kina(interest)}</div></div>
              <div><div className="text-xs text-slate-500">Total Due</div><div className="font-bold text-brand-700">{kina(total)}</div></div>
            </div>
          </div>

          <div className="flex justify-end gap-2 md:col-span-2">
            <Button type="button" variant="secondary" onClick={() => nav(-1)}>Cancel</Button>
            <Button type="submit" loading={loading}>Create Loan</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}