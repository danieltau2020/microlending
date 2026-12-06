import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Button, Input, Select, Modal, Table, Badge, Card, Empty } from '../components/ui.jsx';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Search, Users, Pencil, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PLANS } from '../lib/constants.js';
import { friendlyError } from '@/lib/errors.js';

const TIER_TONE = { new: 'slate', trusted: 'blue', vip: 'purple', blacklisted: 'red' };

export default function Customers() {
  const { org } = useOrg();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('');
  const [modal, setModal] = useState(null);
  const nav = useNavigate();

  const load = async () => {
    setLoading(true);
    let q = supabase.from('customers').select('*').eq('org_id', org.id).order('created_at', { ascending: false });
    if (tier) q = q.eq('trust_tier', tier);
    const { data } = await q;
    setRows(data || []);
    setLoading(false);
  };
  useEffect(() => { if (org) load(); }, [org, tier]);

  const filtered = rows.filter(r =>
    !search || r.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (r.phone || '').includes(search) || (r.employer || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.suburb || '').toLowerCase().includes(search.toLowerCase())
  );

  const plan = PLANS[org?.plan_tier || 'starter'];
  const atLimit = plan.customerLimit !== Infinity && rows.length >= plan.customerLimit;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-sm text-slate-500">{rows.length} borrowers • {org?.plan_tier} plan limit: {plan.customerLimit === Infinity ? '∞' : plan.customerLimit}</p>
        </div>
        <Button disabled={atLimit} onClick={() => setModal({})}><Plus className="h-4 w-4" /> New Customer</Button>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, phone, employer, suburb..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500" />
          </div>
          <Select value={tier} onChange={e => setTier(e.target.value)} className="w-40">
            <option value="">All tiers</option>
            <option value="new">New</option><option value="trusted">Trusted</option>
            <option value="vip">VIP</option><option value="blacklisted">Blacklisted</option>
          </Select>
        </div>

        <Table
          columns={[
            { key: 'full_name', label: 'Name', render: r => (
              <button onClick={() => nav(`/app/customers/${r.id}`)} className="font-medium text-brand-600 hover:underline">{r.full_name}</button>
            )},
            { key: 'phone', label: 'Phone' },
            { key: 'employer', label: 'Employer' },
            { key: 'suburb', label: 'Suburb' },
            { key: 'trust_tier', label: 'Tier', render: r => <Badge tone={TIER_TONE[r.trust_tier]}>{r.trust_tier}</Badge> },
            { key: 'lifetime_borrowed', label: 'Lifetime Borrowed', render: r => 'PGK ' + Number(r.lifetime_borrowed || 0).toFixed(2) },
            { key: 'actions', label: '', render: r => (
              <div className="flex justify-end gap-1">
                <button onClick={() => setModal(r)} className="rounded p-1.5 hover:bg-slate-100"><Pencil className="h-4 w-4 text-slate-600" /></button>
                <button onClick={() => del(r.id)} className="rounded p-1.5 hover:bg-red-50"><Trash2 className="h-4 w-4 text-red-500" /></button>
              </div>
            )}
          ]}
          rows={filtered}
          empty={<Empty icon={Users} title="No customers yet" description="Add your first borrower." action={<Button onClick={() => setModal({})}><Plus className="h-4 w-4" /> Add Customer</Button>} />}
        />
      </Card>

      <CustomerModal open={!!modal} onClose={() => setModal(null)} initial={modal} onSaved={load} />
    </div>
  );

  async function del(id) {
    if (!confirm('Delete this customer?')) return;
    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) return toast.error('Could not delete.');
    toast.success('Deleted.');
    load();
  }
}

function CustomerModal({ open, onClose, initial, onSaved }) {
  const { org } = useOrg();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => { 
    if (open) reset(initial || { trust_tier: 'new', bank_name: 'bsp' }); 
  }, [open, initial, reset]);

  const onSubmit = async (data) => {
    setLoading(true);
    const payload = { ...data, org_id: org.id };
    let res;
    if (initial?.id) res = await supabase.from('customers').update(payload).eq('id', initial.id);
    else res = await supabase.from('customers').insert(payload);
    setLoading(false);
    if (res.error) return toast.error(friendlyError(res.error, 'Could not save customer.'));
    toast.success(initial?.id ? 'Customer updated.' : 'Customer added.');
    onSaved(); onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Edit Customer' : 'New Customer'} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button form="cust-form" type="submit" loading={loading}>Save</Button></>}>
      <form id="cust-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Details */}
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Personal Details</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Full name" {...register('full_name', { required: 'Required' })} error={errors.full_name?.message} />
            <Input label="Phone" {...register('phone')} />
            <Input label="Email" type="email" {...register('email')} />
            <Input label="NID Number" {...register('nid_number')} />
            <Input label="Employer" {...register('employer')} />
            <Input label="Employment ID" {...register('employment_id')} />
            <Input label="Suburb / Settlement" {...register('suburb')} />
            <Select label="Trust tier" {...register('trust_tier')}>
              <option value="new">New</option>
              <option value="trusted">Trusted</option>
              <option value="vip">VIP</option>
              <option value="blacklisted">Blacklisted</option>
            </Select>
          </div>
        </div>

        {/* Bank Account Details */}
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Bank Account (for loan disbursement)</h3>
          <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800 mb-3">
            💡 This is where you'll send the loan money. Make sure the account details are correct.
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Select label="Bank" {...register('bank_name')}>
              <option value="bsp">BSP (Bank of South Pacific)</option>
              <option value="credit_bank">Credit Bank</option>
              <option value="kina_bank">Kina Bank</option>
              <option value="tisa_bank">Tisa Bank</option>
              <option value="pngbc">PNG Banking Corporation</option>
              <option value="other">Other</option>
            </Select>
            <Input label="Branch Code / BSB" {...register('bank_branch')} placeholder="e.g. 011" />
            <Input label="Account number" {...register('bank_account_number')} placeholder="e.g. 12345678" />
            <Input label="Account name (as shown on account)" {...register('bank_account_name')} placeholder="e.g. John Kila" />
          </div>
        </div>

        {/* Guarantor */}
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Guarantor (optional)</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Guarantor name" {...register('guarantor_name')} />
            <Input label="Guarantor phone" {...register('guarantor_phone')} />
          </div>
        </div>

        {/* Notes */}
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Notes</h3>
          <Input label="Notes" as="textarea" {...register('notes')} />
        </div>
      </form>
    </Modal>
  );
}