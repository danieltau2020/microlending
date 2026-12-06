import { useState, useEffect } from 'react';
import { Modal, Button, Input, Select, Textarea } from './ui.jsx';
import { Upload, Loader2, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { generateLoanTransferReference, uploadLoanReceipt, submitLoanTransfer } from '../lib/loan-transfers.js';
import { fetchBankDetails } from '../lib/billing.js';
import { friendlyError } from '../lib/errors.js';

export default function LoanTransferModal({ open, onClose, type, loan, org, onVerified }) {
  const [step, setStep] = useState('details');
  const [reference, setReference] = useState('');
  const [generating, setGenerating] = useState(false);
  const [banks, setBanks] = useState(null);
  const [bankUsed, setBankUsed] = useState('bsp');
  const [payerName, setPayerName] = useState('');
  const [payerAccount, setPayerAccount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAccount, setRecipientAccount] = useState('');
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRepayment = type === 'repayment';
  const amount = isRepayment ? Number(loan.balance) : Number(loan.principal);

  // Reset all state when modal opens/closes
  useEffect(() => {
    if (!open) {
      // Modal closing - reset everything
      setStep('details');
      setReference('');
      setBanks(null);
      setBankUsed('bsp');
      setPayerName('');
      setPayerAccount('');
      setRecipientName('');
      setRecipientAccount('');
      setFile(null);
      setNotes('');
    } else {
      // Modal opening - pre-fill names
      if (isRepayment) {
        setPayerName(loan.customers?.full_name || '');
      } else {
        setRecipientName(loan.customers?.full_name || '');
      }
    }
  }, [open, loan, isRepayment]);

  const start = async () => {
    setGenerating(true);
    try {
      const ref = await generateLoanTransferReference(type);
      setReference(ref);
      const b = await fetchBankDetails();
      setBanks(b);
    } catch (e) {
      toast.error(friendlyError(e, 'Could not prepare this payment. Please try again.'));
    }
    setGenerating(false);
  };

  const copyRef = () => {
    navigator.clipboard.writeText(reference);
    toast.success('Reference copied!');
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0] || null);
  };

  const submit = async () => {
    if (!file) return toast.error('Please choose your bank receipt image first.');
    if (isRepayment && !payerName.trim()) return toast.error('Please enter the name of the person who paid.');
    if (!isRepayment && !recipientName.trim()) return toast.error('Please enter the name of the person receiving the money.');

    setSubmitting(true);
    try {
      // 1) Upload receipt FIRST
      const path = await uploadLoanReceipt({ orgId: org.id, key: reference, file });

      // 2) Then save the row
      await submitLoanTransfer({
        orgId: org.id, loanId: loan.id, type, amount, reference, bankUsed,
        payerName: isRepayment ? payerName : null,
        payerAccount: isRepayment ? payerAccount : null,
        recipientName: !isRepayment ? recipientName : null,
        recipientAccount: !isRepayment ? recipientAccount : null,
        receiptPath: path, notes
      });

      toast.success(isRepayment
        ? 'Repayment receipt submitted. You can verify it below once the money is in your account.'
        : 'Disbursement receipt submitted. You can verify it below once the money has left your account.');
      onClose();
      onVerified?.();
    } catch (e) {
      toast.error(friendlyError(e, 'Could not submit the receipt. Please try again.'));
    }
    setSubmitting(false);
  };

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title={isRepayment ? 'Record Bank Repayment' : 'Record Bank Disbursement'} size="lg">
      {step === 'details' && !reference && (
        <div className="flex flex-col items-center justify-center py-10">
          <Button onClick={start} loading={generating}>
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" /> Preparing...</> : 'Generate reference'}
          </Button>
        </div>
      )}

      {step === 'details' && reference && banks && (
        <div className="space-y-4">
          <div className="rounded-lg border-2 border-brand-500 bg-brand-50 p-4 text-center">
            <div className="text-xs uppercase text-slate-500">Your unique reference</div>
            <div className="mt-1 flex items-center justify-center gap-2 font-mono text-2xl font-bold text-brand-700">
              {reference}
              <button onClick={copyRef} className="rounded p-1 hover:bg-white"><Copy className="h-5 w-5" /></button>
            </div>
            <div className="mt-1 text-xs text-slate-500">Put this EXACTLY in the payment description</div>
          </div>

          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            <b>Amount:</b> PGK {amount.toFixed(2)}<br />
            <b>Loan:</b> {loan.loan_number}<br />
            <b>Borrower:</b> {loan.customers?.full_name}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="font-semibold text-slate-800">{banks.bsp_bank_name}</div>
              <div className="mt-1 text-xs text-slate-600">Account: <b className="font-mono">{banks.bsp_account_number}</b></div>
              <div className="text-xs text-slate-600">Name: <b>{banks.bsp_account_name}</b></div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="font-semibold text-slate-800">{banks.credit_bank_name}</div>
              <div className="mt-1 text-xs text-slate-600">Account: <b className="font-mono">{banks.credit_account_number}</b></div>
              <div className="text-xs text-slate-600">Name: <b>{banks.credit_account_name}</b></div>
            </div>
          </div>

          <Select label="Which bank was used?" value={bankUsed} onChange={e => setBankUsed(e.target.value)}>
            <option value="bsp">BSP</option>
            <option value="credit_bank">Credit Bank</option>
            <option value="kina_bank">Kina Bank</option>
            <option value="other">Other</option>
          </Select>

          {isRepayment ? (
            <>
              <Input label="Payer name" value={payerName} onChange={e => setPayerName(e.target.value)} />
              <Input label="Payer account (optional)" value={payerAccount} onChange={e => setPayerAccount(e.target.value)} />
            </>
          ) : (
            <>
              <Input label="Recipient name (borrower)" value={recipientName} onChange={e => setRecipientName(e.target.value)} />
              <Input label="Recipient account" value={recipientAccount} onChange={e => setRecipientAccount(e.target.value)} />
            </>
          )}

          <Button className="w-full" onClick={() => setStep('upload')}>I've made the transfer — upload receipt</Button>
        </div>
      )}

      {step === 'upload' && (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Upload bank receipt</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              {file ? file.name : 'Choose file'}
              <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handleFileChange} key={file?.name || 'empty'} />
            </label>
            {file && (
              <button onClick={() => setFile(null)} className="mt-2 text-xs text-red-600 hover:underline">
                Remove file
              </button>
            )}
          </div>
          <Textarea label="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} />
          <Button className="w-full" onClick={submit} loading={submitting}>Submit for verification</Button>
          <Button variant="ghost" className="w-full" onClick={() => setStep('details')}>Back</Button>
        </div>
      )}
    </Modal>
  );
}