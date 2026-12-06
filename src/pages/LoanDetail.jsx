import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Card, Button, Badge, Modal, Input, Select, Textarea, Spinner } from '../components/ui.jsx';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { kina, shortDate } from '../lib/format.js';
import { ArrowLeft, RotateCw, FileDown } from 'lucide-react';
import { loanStatementPdf } from '../lib/pdf.js';
import LoanTransferModal from '../components/LoanTransferModal.jsx';
import { listLoanTransfers, verifyLoanTransfer, rejectLoanTransfer, getLoanReceiptUrl } from '../lib/loan-transfers.js';
import { friendlyError } from '@/lib/errors.js';

export default function LoanDetail() {
  const { id } = useParams();
  const { org } = useOrg();
  const [loan, setLoan] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [repayments, setRepayments] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [repayModal, setRepayModal] = useState(false);
  const [disburseModal, setDisburseModal] = useState(false);
  const [rolloverModal, setRolloverModal] = useState(false);
  const [viewReceipt, setViewReceipt] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data: l } = await supabase.from('loans').select('*, customers(full_name)').eq('id', id).single();
    setLoan(l);
    if (l) {
      const { data: c } = await supabase.from('customers').select('*').eq('id', l.customer_id).single();
      setCustomer(c);
      const { data: r } = await supabase.from('repayments').select('*').eq('loan_id', id).order('recorded_at', { ascending: false });
      setRepayments(r || []);
      const t = await listLoanTransfers(id);
      setTransfers(t);
    }
    setLoading(false);
  };
  useEffect(() => { load(); }, [id]);

  if (loading) return <Spinner />;
  if (!loan) return <div>Loan not found.</div>;

  const downloadPdf = () => loanStatementPdf({
    org: { business_name: org?.name || 'Micro Lending' }, loan, customer, repayments
  });

  const handleVerify = async (transferId) => {
    if (!confirm('Verify this transfer? This will record the repayment/disbursement.')) return;
    try {
      await verifyLoanTransfer(transferId);
      toast.success('Transfer verified.');
      load();
    } catch (e) { 
        // handleVerify catch:
        toast.error(friendlyError(e, 'Could not verify this transfer. Please try again.')); }
  };

  const handleReject = async () => {
    try {
      await rejectLoanTransfer(rejectModal.id, rejectReason);
      toast.success('Transfer rejected.');
      setRejectModal(null); setRejectReason('');
      load();
    } catch (e) { 
      // handleReject catch:
      toast.error(friendlyError(e, 'Could not reject this transfer. Please try again.')); }
  };

  return (
    <div className="space-y-5">
      <Link to="/app/loans" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Back to loans
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{loan.loan_number}</h1>
              <Badge tone={loan.status==='paid'?'green':loan.status==='overdue'?'red':loan.status==='pending'?'amber':'blue'}>{loan.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">Borrower: <Link to={`/app/customers/${customer?.id}`} className="text-brand-600 hover:underline">{customer?.full_name}</Link></p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={downloadPdf}><FileDown className="h-4 w-4" /> PDF</Button>
            {loan.status === 'pending' && (
              <Button onClick={() => setDisburseModal(true)}>Record Disbursement</Button>
            )}
            {loan.status !== 'paid' && loan.status !== 'pending' && (
              <Button variant="secondary" onClick={() => setRepayModal(true)}>Record Bank Repayment</Button>
            )}
            {loan.status !== 'paid' && loan.status !== 'pending' && (
              <Button variant="secondary" onClick={() => setRolloverModal(true)}><RotateCw className="h-4 w-4" /> Rollover</Button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <Mini label="Principal" value={kina(loan.principal)} />
          <Mini label={`Interest (${loan.interest_rate}%)`} value={kina(loan.total_due - loan.principal)} />
          <Mini label="Total Due" value={kina(loan.total_due)} />
          <Mini label="Balance" value={kina(loan.balance)} highlight />
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <Mini label="Disbursed" value={shortDate(loan.disbursement_date)} />
          <Mini label="Due" value={shortDate(loan.due_date)} />
          <Mini label="Rollovers" value={loan.rollover_count} />
        </div>
      </Card>

      {transfers.length > 0 && (
        <Card>
          <h3 className="mb-3 font-semibold">Bank Transfer Verifications</h3>
          <div className="space-y-3">
            {transfers.map(t => (
              <div key={t.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={t.type === 'repayment' ? 'green' : 'blue'}>{t.type}</Badge>
                      <Badge tone={t.status === 'verified' ? 'green' : t.status === 'rejected' ? 'red' : 'amber'}>{t.status}</Badge>
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{t.reference}</code>
                    </div>
                    <div className="mt-1 text-sm text-slate-600">
                      Amount: <b>PGK {Number(t.amount).toFixed(2)}</b> • Bank: <b>{t.bank_used}</b>
                    </div>
                    {t.payer_name && <div className="text-sm text-slate-600">Payer: {t.payer_name}</div>}
                    {t.recipient_name && <div className="text-sm text-slate-600">Recipient: {t.recipient_name}</div>}
                    {t.rejection_reason && <div className="mt-1 text-sm text-red-500">Reason: {t.rejection_reason}</div>}
                  </div>
                  <div className="flex gap-2">
                    {t.receipt_url && (
                      <Button variant="secondary" size="sm" onClick={async () => {
                        const url = await getLoanReceiptUrl(t.receipt_url);
                        setViewReceipt(url);
                      }}>View receipt</Button>
                    )}
                    {t.status === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => handleVerify(t.id)}>Verify</Button>
                        <Button variant="danger" size="sm" onClick={() => setRejectModal(t)}>Reject</Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h3 className="mb-3 font-semibold">Repayment History</h3>
        {repayments.length ? (
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs uppercase text-slate-500">
              <th className="px-3 py-2">Date</th><th className="px-3 py-2">Method</th>
              <th className="px-3 py-2">Reference</th><th className="px-3 py-2 text-right">Amount</th>
            </tr></thead>
            <tbody>
              {repayments.map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="px-3 py-2">{shortDate(r.recorded_at)}</td>
                  <td className="px-3 py-2">{r.method}</td>
                  <td className="px-3 py-2">{r.reference || '—'}</td>
                  <td className="px-3 py-2 text-right font-medium text-emerald-600">{kina(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="py-6 text-center text-sm text-slate-500">No repayments yet.</div>}
      </Card>

      <LoanTransferModal open={repayModal} onClose={() => setRepayModal(false)} type="repayment" loan={loan} org={org} onVerified={load} />
      <LoanTransferModal open={disburseModal} onClose={() => setDisburseModal(false)} type="disbursement" loan={loan} org={org} onVerified={load} />

      <RolloverModal open={rolloverModal} onClose={() => setRolloverModal(false)} loan={loan} onSaved={load} />

      <Modal open={!!viewReceipt} onClose={() => setViewReceipt(null)} title="Bank Receipt" size="lg">
        {viewReceipt && (
          viewReceipt.match(/\.(png|jpe?g|gif|webp)$/i)
            ? <img src={viewReceipt} alt="Receipt" className="max-h-[70vh] w-full rounded object-contain" />
            : <iframe src={viewReceipt} className="h-[70vh] w-full rounded border" title="Receipt" />
        )}
      </Modal>

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject transfer"
        footer={<>
          <Button variant="secondary" onClick={() => setRejectModal(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleReject}>Reject</Button>
        </>}>
        <Textarea label="Reason" value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
      </Modal>
    </div>
  );
}

function Mini({ label, value, highlight }) {
  return (
    <div className={`rounded-lg p-3 ${highlight ? 'bg-brand-50' : 'bg-slate-50'}`}>
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-1 text-lg font-bold ${highlight ? 'text-brand-700' : 'text-slate-900'}`}>{value}</div>
    </div>
  );
}

function RolloverModal({ open, onClose, loan, onSaved }) {
  const { register, handleSubmit } = useForm({ defaultValues: { fee: 0, new_due_date: '', reason: '' } });
  const [loading, setLoading] = useState(false);
  const onSubmit = async (data) => {
      setLoading(true);
      try {
        const fee = Number(data.fee);
        await supabase.from('rollovers').insert({
          org_id: loan.org_id, loan_id: loan.id, fee, new_due_date: data.new_due_date, reason: data.reason
        });
        const { error } = await supabase.from('loans').update({
          due_date: data.new_due_date,
          balance: Number(loan.balance) + fee,
          total_due: Number(loan.total_due) + fee,
          rollover_count: loan.rollover_count + 1,
          rollover_fee: Number(loan.rollover_fee) + fee,
          status: 'active'
        }).eq('id', loan.id);
        if (error) throw error;
        toast.success('Loan rolled over.');
        onClose(); onSaved();
      } catch (e) {
        toast.error(friendlyError(e, 'Could not roll over this loan. Please try again.'));
      }
      setLoading(false);
    };
  return (
    <Modal open={open} onClose={onClose} title="Rollover Loan"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button form="roll-form" type="submit" loading={loading}>Rollover</Button></>}>
      <form id="roll-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <Input label="Rollover fee (PGK)" type="number" step="0.01" {...register('fee', { required: true })} />
        <Input label="New due date" type="date" {...register('new_due_date', { required: true })} />
        <Input label="Reason" {...register('reason')} />
      </form>
    </Modal>
  );
}