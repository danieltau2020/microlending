import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, Button, Badge, Spinner, Modal, Textarea } from '../../components/ui.jsx';
import { listPendingPayments, approvePayment, rejectPayment, checkIsPlatformAdmin, getReceiptUrl } from '../../lib/billing.js';
import { kina } from '../../lib/format.js';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { Check, X, Eye, ShieldAlert } from 'lucide-react';
import { friendlyError } from '@/lib/errors.js';

export default function Verifications() {
  const [isAdmin, setIsAdmin] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    (async () => {
      const admin = await checkIsPlatformAdmin();
      setIsAdmin(admin);
      if (admin) {
        const p = await listPendingPayments();
        setPayments(p);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner />;
  if (isAdmin === false) return <Navigate to="/app" replace />;

  const load = async () => setPayments(await listPendingPayments());

  const handleApprove = async (p) => {
    if (!confirm(`Approve payment ${p.reference} for PGK ${p.amount}?`)) return;
    try {
      await approvePayment(p.id);
      toast.success('Payment approved. Subscription activated.');
      load();
    } catch (e) { toast.error(friendlyError(e, 'Could not approve this payment. Please try again.')); }
  };

  const handleReject = async () => {
    try {
      await rejectPayment(rejectModal.id, reason);
      toast.success('Payment rejected.');
      setRejectModal(null); setReason('');
      load();
    } catch (e) { toast.error(friendlyError(e, 'Could not reject this payment. Please try again.')); }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500 text-white"><ShieldAlert className="h-5 w-5" /></div>
        <div>
          <h1 className="text-2xl font-bold">Payment Verifications</h1>
          <p className="text-sm text-slate-500">Review bank transfer receipts and activate subscriptions.</p>
        </div>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Pending ({payments.length})</h3>
          <Button variant="secondary" size="sm" onClick={load}>Refresh</Button>
        </div>

        {payments.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">No pending payments. 🎉</div>
        ) : (
          <div className="space-y-3">
            {payments.map(p => (
              <div key={p.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{p.organizations?.name}</span>
                      <Badge tone="amber">pending</Badge>
                    </div>
                    <div className="mt-1 text-sm text-slate-600">Plan: <b>{p.plan_tier}</b> • Amount: <b>{kina(p.amount)}</b></div>
                    <div className="mt-1 text-sm text-slate-600">Reference: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{p.reference}</code></div>
                    <div className="mt-1 text-sm text-slate-600">Bank: <b>{p.bank_used === 'bsp' ? 'BSP' : p.bank_used === 'credit_bank' ? 'Credit Bank' : p.bank_used}</b>{p.payer_name && <> • Payer: <b>{p.payer_name}</b></>}</div>
                    <div className="mt-1 text-xs text-slate-500">Submitted {format(parseISO(p.submitted_at), 'dd MMM yyyy, HH:mm')}</div>
                    {p.notes && <div className="mt-1 text-sm italic text-slate-600">"{p.notes}"</div>}
                  </div>
                  <div className="flex gap-2">
                    {p.receipt_url && (
                      <Button variant="secondary" size="sm" onClick={async () => {
                        const url = await getReceiptUrl(p.receipt_url);
                        setViewing({ ...p, receiptUrl: url });
                      }}><Eye className="h-4 w-4" /> View receipt</Button>
                    )}
                    <Button size="sm" onClick={() => handleApprove(p)}><Check className="h-4 w-4" /> Approve</Button>
                    <Button variant="danger" size="sm" onClick={() => setRejectModal(p)}><X className="h-4 w-4" /> Reject</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={`Receipt — ${viewing?.reference}`} size="lg">
        {viewing?.receiptUrl && (
          viewing.receiptUrl.match(/\.(png|jpe?g|gif|webp)$/i)
            ? <img src={viewing.receiptUrl} alt="Receipt" className="max-h-[70vh] w-full rounded object-contain" />
            : <iframe src={viewing.receiptUrl} className="h-[70vh] w-full rounded border" title="Receipt" />
        )}
      </Modal>

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject payment"
        footer={<>
          <Button variant="secondary" onClick={() => setRejectModal(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleReject}>Reject</Button>
        </>}>
        <Textarea label="Reason (will be shown to the customer)" value={reason} onChange={e => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}