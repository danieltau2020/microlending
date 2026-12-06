import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Card, Table, Spinner, Button, Modal, Select, Input, Textarea } from '../components/ui.jsx';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, Wallet } from 'lucide-react';
import { kina, shortDate } from '../lib/format.js';
import { friendlyError } from '../lib/errors.js';

// ✅ This line was missing — it's what App.jsx imports
export default function Repayments() {
  const { org } = useOrg();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [loans, setLoans] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [customerBalance, setCustomerBalance] = useState(0);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('repayments')
      .select('*, loans!inner(loan_number, customer_id, customers(full_name))')
      .eq('org_id', org.id)
      .order('recorded_at', { ascending: false });
    setRows(data || []);
    setLoading(false);
  };

  // Only load customers who have active/overdue loans
  const loadCustomers = async () => {
    const { data } = await supabase
      .from('customers')
      .select('id, full_name, loans!inner(id, balance, status)')
      .eq('org_id', org.id)
      .in('loans.status', ['active', 'overdue'])
      .order('full_name');

    // Deduplicate customers (one customer might have multiple active loans)
    const unique = new Map();
    (data || []).forEach(c => {
      if (!unique.has(c.id)) {
        unique.set(c.id, { id: c.id, full_name: c.full_name });
      }
    });
    setCustomers(Array.from(unique.values()));
  };

  const loadLoans = async (customerId) => {
    if (!customerId) {
      setLoans([]);
      setCustomerBalance(0);
      return;
    }
    const { data } = await supabase
      .from('loans')
      .select('id, loan_number, balance, status, due_date')
      .eq('customer_id', customerId)
      .in('status', ['active', 'overdue'])
      .order('due_date');
    setLoans(data || []);

    // Calculate total outstanding balance for this customer
    const total = (data || []).reduce((sum, l) => sum + Number(l.balance), 0);
    setCustomerBalance(total);
  };

  useEffect(() => {
    if (org) {
      load();
      loadCustomers();
    }
  }, [org]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Repayments</h1>
          <p className="text-sm text-slate-500">{rows.length} transactions</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> Record Repayment
        </Button>
      </div>
      <Card>
        <Table
          columns={[
            { key: 'recorded_at', label: 'Date', render: r => shortDate(r.recorded_at) },
            { key: 'customer', label: 'Customer', render: r => r.loans?.customers?.full_name },
            { key: 'loan', label: 'Loan', render: r => r.loans?.loan_number },
            { key: 'method', label: 'Method', render: r => r.method.replace('_', ' ') },
            { key: 'reference', label: 'Reference' },
            { key: 'amount', label: 'Amount', render: r => <span className="font-semibold text-emerald-600">{kina(r.amount)}</span> }
          ]}
          rows={rows}
          empty={<div className="py-10 text-center text-sm text-slate-500">No repayments yet.</div>}
        />
      </Card>

      <RepaymentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => { load(); loadCustomers(); setModalOpen(false); }}
        customers={customers}
        loans={loans}
        selectedCustomer={selectedCustomer}
        setSelectedCustomer={setSelectedCustomer}
        loadLoans={loadLoans}
        customerBalance={customerBalance}
        org={org}
      />
    </div>
  );
}

function RepaymentModal({ open, onClose, onSaved, customers, loans, selectedCustomer, setSelectedCustomer, loadLoans, customerBalance, org }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const { error } = await supabase.from('repayments').insert({
        org_id: org.id,
        loan_id: data.loan_id,
        amount: Number(data.amount),
        method: data.method,
        reference: data.reference || null,
        recorded_by: (await supabase.auth.getUser()).data.user?.id
      });
      if (error) throw error;
      toast.success('Repayment recorded.');
      reset();
      setSelectedCustomer('');
      onSaved();
    } catch (e) {
      toast.error(friendlyError(e, 'Could not record repayment.'));
    }
    setLoading(false);
  };

  const handleCustomerChange = (e) => {
    const customerId = e.target.value;
    setSelectedCustomer(customerId);
    loadLoans(customerId);
    reset({ loan_id: '', amount: '', method: 'cash', reference: '', notes: '' });
  };

  const handleClose = () => {
    reset();
    setSelectedCustomer('');
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="Record Repayment" size="md"
      footer={<><Button variant="secondary" onClick={handleClose}>Cancel</Button><Button form="repay-form" type="submit" loading={loading}>Save</Button></>}>
      <form id="repay-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Select label="Customer" {...register('customer_id', { required: 'Required' })} error={errors.customer_id?.message} onChange={handleCustomerChange} value={selectedCustomer}>
          <option value="">Select customer…</option>
          {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </Select>

        {selectedCustomer && (
          <div className="rounded-lg bg-brand-50 p-3 flex items-center gap-3">
            <Wallet className="h-5 w-5 text-brand-600" />
            <div>
              <div className="text-xs text-slate-500">Total Outstanding Balance</div>
              <div className="text-lg font-bold text-brand-700">{kina(customerBalance)}</div>
            </div>
          </div>
        )}

        <Select label="Loan" {...register('loan_id', { required: 'Required' })} error={errors.loan_id?.message} disabled={!selectedCustomer}>
          <option value="">Select loan…</option>
          {loans.map(l => (
            <option key={l.id} value={l.id}>
              {l.loan_number} — Balance: {kina(l.balance)} (Due: {shortDate(l.due_date)})
            </option>
          ))}
        </Select>

        <Input label="Amount (PGK)" type="number" step="0.01" {...register('amount', { required: 'Required', min: 0.01 })} error={errors.amount?.message} placeholder={customerBalance > 0 ? `e.g. ${customerBalance.toFixed(2)}` : ''} />

        <Select label="Method" {...register('method', { required: 'Required' })}>
          <option value="cash">Cash</option>
          <option value="bsp_transfer">BSP Transfer</option>
          <option value="credit_bank_transfer">Credit Bank Transfer</option>
          <option value="kina_transfer">Kina Bank Transfer</option>
          <option value="other">Other</option>
        </Select>

        <Input label="Reference / Receipt #" {...register('reference')} placeholder="e.g. bank transfer reference" />

        <Textarea label="Notes (optional)" {...register('notes')} />
      </form>
    </Modal>
  );
}