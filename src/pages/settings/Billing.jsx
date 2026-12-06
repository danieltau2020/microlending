import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrg } from '../../context/OrgContext.jsx';
import { Card, Button, Badge, Spinner, Input, Select, Textarea } from '../../components/ui.jsx';
import { PLANS } from '../../lib/constants.js';
import { format, parseISO, isPast } from 'date-fns';
import toast from 'react-hot-toast';
import { Check, Copy, Upload, Building2, Loader2 } from 'lucide-react';
import { fetchBankDetails, generateReference, uploadReceipt, submitPayment, notifyAdmin } from '../../lib/billing.js';
import { kina } from '../../lib/format.js';
import { supabase } from '../../lib/supabase.js';
import { friendlyError } from '@/lib/errors.js';

export default function Billing() {
  const { org, refresh } = useOrg();
  const [params, setParams] = useSearchParams();
  const [banks, setBanks] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const b = await fetchBankDetails();
      setBanks(b);
      const { data } = await supabase.from('subscription_payments').select('*').eq('org_id', org.id).order('submitted_at', { ascending: false });
      setPayments(data || []);
      setLoading(false);
    })();
  }, [org]);

  if (loading || !banks) return <Spinner />;

  const trialing = org.subscription_status === 'trialing';
  const trialOver = trialing && org.trial_ends_at && isPast(parseISO(org.trial_ends_at));
  const active = org.subscription_status === 'active';

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">Current plan</h3>
            <div className="mt-1 flex items-center gap-2">
              <Badge tone={active ? 'green' : trialing && !trialOver ? 'blue' : 'red'}>
                {active ? 'Active' : trialing ? 'Trial' : 'Inactive'}
              </Badge>
              <span className="text-sm text-slate-600">{PLANS[org.plan_tier || 'starter'].name}</span>
            </div>
            {org.trial_ends_at && <p className="mt-1 text-xs text-slate-500">Trial ends {format(parseISO(org.trial_ends_at), 'dd MMM yyyy')}</p>}
            {org.current_period_end && active && <p className="mt-1 text-xs text-slate-500">Current period ends {format(parseISO(org.current_period_end), 'dd MMM yyyy')}</p>}
          </div>
        </div>
      </Card>

      <div>
        <h3 className="mb-3 font-semibold">Choose a plan</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(PLANS).map(([k, p]) => (
            <PlanCard key={k} tier={k} plan={p} current={org.plan_tier === k} banks={banks} org={org} onSubmitted={() => refresh()} />
          ))}
        </div>
      </div>

      <Card>
        <h3 className="mb-3 font-semibold">Your payment history</h3>
        {payments.length ? (
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs uppercase text-slate-500">
              <th className="py-2">Reference</th><th className="py-2">Plan</th>
              <th className="py-2">Amount</th><th className="py-2">Bank</th>
              <th className="py-2">Submitted</th><th className="py-2">Status</th>
            </tr></thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-2 font-mono text-xs">{p.reference}</td>
                  <td className="py-2">{p.plan_tier}</td>
                  <td className="py-2">{kina(p.amount)}</td>
                  <td className="py-2">{p.bank_used === 'bsp' ? 'BSP' : p.bank_used === 'credit_bank' ? 'Credit Bank' : p.bank_used || '—'}</td>
                  <td className="py-2">{format(parseISO(p.submitted_at), 'dd MMM yyyy')}</td>
                  <td className="py-2">
                    <Badge tone={p.status === 'verified' ? 'green' : p.status === 'rejected' ? 'red' : p.status === 'pending' ? 'amber' : 'slate'}>{p.status}</Badge>
                    {p.rejection_reason && <div className="text-xs text-red-500">{p.rejection_reason}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="py-6 text-center text-sm text-slate-500">No payments yet.</p>}
      </Card>
    </div>
  );
}

function PlanCard({ tier, plan, current, banks, org, onSubmitted }) {
  const [step, setStep] = useState(null);
  const [reference, setReference] = useState('');
  const [generating, setGenerating] = useState(false);
  const [bankUsed, setBankUsed] = useState('bsp');
  const [payerName, setPayerName] = useState('');
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const startPayment = async () => {
    setGenerating(true);
    try {
      const ref = await generateReference();
      setReference(ref);
      setStep('details');
    } catch (e) { toast.error(friendlyError(e, 'Could not prepare this plan. Please try again.')); }
    setGenerating(false);
  };

  const copyRef = () => { navigator.clipboard.writeText(reference); toast.success('Reference copied!'); };

  const submit = async () => {
    if (!file) return toast.error('Please choose your bank receipt image first.');
    if (!payerName.trim()) return toast.error('Please enter your name as it appears on the receipt.');
    setSubmitting(true);
    try {
      const path = await uploadReceipt({ orgId: org.id, key: reference, file }); // upload first
      await submitPayment({
        orgId: org.id, planTier: tier, amount: plan.price, reference,
        bankUsed, payerName, receiptPath: path, notes
      });
      await notifyAdmin({ paymentId: reference, orgName: org.name, reference, amount: plan.price, planTier: tier });
      toast.success('Payment submitted! We\'ll verify it within 24 hours.');
      setStep(null);
      onSubmitted();
    } catch (e) {
      toast.error(friendlyError(e, 'Could not submit your payment. Please try again.'));
    }
    setSubmitting(false);
  };

  return (
    <Card className={current ? 'ring-2 ring-brand-500' : ''}>
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{plan.name}</h3>
        {current && <Badge tone="blue">Current</Badge>}
      </div>
      <div className="mt-2 text-3xl font-bold">PGK {plan.price.toFixed(2)}</div>
      <div className="text-xs text-slate-500">per month</div>
      <ul className="mt-4 space-y-2 text-sm text-slate-600">
        <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {plan.customerLimit === Infinity ? 'Unlimited' : plan.customerLimit} customers</li>
        <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> {plan.userLimit === Infinity ? 'Unlimited' : plan.userLimit} users</li>
        {plan.pdf && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> PDF exports</li>}
        {tier === 'enterprise' && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Priority support</li>}
      </ul>

      {step === null && (
        <Button disabled={current} className="mt-5 w-full" onClick={startPayment}>
          {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</> : current ? 'Current plan' : 'Subscribe via bank transfer'}
        </Button>
      )}

      {step === 'details' && (
        <div className="mt-5 space-y-3 rounded-lg bg-slate-50 p-3 text-sm">
          <div className="rounded-lg border-2 border-brand-500 bg-white p-3 text-center">
            <div className="text-xs uppercase text-slate-500">Your unique reference</div>
            <div className="mt-1 flex items-center justify-center gap-2 font-mono text-xl font-bold text-brand-700">
              {reference}
              <button onClick={copyRef} className="rounded p-1 hover:bg-slate-100"><Copy className="h-4 w-4" /></button>
            </div>
            <div className="mt-1 text-xs text-slate-500">Put this EXACTLY in the payment description</div>
          </div>

          <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
            <b>How to pay:</b> Transfer <b>PGK {plan.price.toFixed(2)}</b> to one of the bank accounts below, and include reference <b>{reference}</b> in the description. Then upload your receipt.
          </div>

          <div className="space-y-2">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <Building2 className="h-4 w-4" /> {banks.bsp_bank_name}
              </div>
              <div className="mt-1 text-xs text-slate-600">Account name: <b>{banks.bsp_account_name}</b></div>
              <div className="text-xs text-slate-600">Account number: <b className="font-mono">{banks.bsp_account_number}</b></div>
              {banks.bsp_branch && <div className="text-xs text-slate-600">Branch: {banks.bsp_branch}</div>}
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <Building2 className="h-4 w-4" /> {banks.credit_bank_name}
              </div>
              <div className="mt-1 text-xs text-slate-600">Account name: <b>{banks.credit_account_name}</b></div>
              <div className="text-xs text-slate-600">Account number: <b className="font-mono">{banks.credit_account_number}</b></div>
              {banks.credit_branch && <div className="text-xs text-slate-600">Branch: {banks.credit_branch}</div>}
            </div>
          </div>

          <Select label="Which bank did you use?" value={bankUsed} onChange={e => setBankUsed(e.target.value)}>
            <option value="bsp">BSP</option>
            <option value="credit_bank">Credit Bank</option>
            <option value="other">Other bank</option>
          </Select>

          <Input label="Your name (as shown on the receipt)" value={payerName} onChange={e => setPayerName(e.target.value)} />

          <Button className="w-full" onClick={() => setStep('upload')}>I've made the transfer — upload receipt</Button>
          <Button variant="ghost" className="w-full" onClick={() => setStep(null)}>Cancel</Button>
        </div>
      )}

      {step === 'upload' && (
        <div className="mt-5 space-y-3 text-sm">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Upload receipt (screenshot or PDF)</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              {file ? file.name : 'Choose file'}
              <input type="file" className="hidden" accept="image/*,application/pdf" onChange={e => setFile(e.target.files[0])} />
            </label>
          </div>
          <Textarea label="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} />
          <Button className="w-full" onClick={submit} loading={submitting}>Submit for verification</Button>
          <Button variant="ghost" className="w-full" onClick={() => setStep('details')}>Back</Button>
        </div>
      )}
    </Card>
  );
}