import { supabase } from './supabase.js';

export async function generateLoanTransferReference(type) {
  const { data, error } = await supabase.rpc('generate_loan_transfer_reference', { p_type: type });
  if (error) throw error;
  return data;
}

// Upload using the REFERENCE as the filename (exists before the row is created)
export async function uploadLoanReceipt({ orgId, key, file }) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${orgId}/${key}.${ext}`;
  const { error } = await supabase.storage
    .from('loan-receipts')
    .upload(path, file, { upsert: true });
  if (error) throw error;
  return path;
}

export async function submitLoanTransfer({ orgId, loanId, type, amount, reference, bankUsed, payerName, payerAccount, recipientName, recipientAccount, receiptPath, notes }) {
  const { data, error } = await supabase.from('loan_bank_transfers').insert({
    org_id: orgId, loan_id: loanId, type, amount, reference,
    bank_used: bankUsed, payer_name: payerName, payer_account: payerAccount,
    recipient_name: recipientName, recipient_account: recipientAccount,
    receipt_url: receiptPath, notes
  }).select().single();
  if (error) throw error;
  return data;
}

export async function getLoanReceiptUrl(path) {
  if (!path) return null;
  const { data } = await supabase.storage.from('loan-receipts').createSignedUrl(path, 3600);
  return data?.signedUrl;
}

export async function listPendingLoanTransfers(orgId) {
  const { data, error } = await supabase
    .from('loan_bank_transfers')
    .select('*, loans!inner(loan_number, customer_id, customers(full_name))')
    .eq('org_id', orgId)
    .eq('status', 'pending')
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function listLoanTransfers(loanId) {
  const { data, error } = await supabase
    .from('loan_bank_transfers')
    .select('*')
    .eq('loan_id', loanId)
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function verifyLoanTransfer(transferId) {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.rpc('verify_loan_transfer', { p_transfer_id: transferId, p_user_id: user.id });
  if (error) throw error;
}

export async function rejectLoanTransfer(transferId, reason) {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.rpc('reject_loan_transfer', { p_transfer_id: transferId, p_user_id: user.id, p_reason: reason });
  if (error) throw error;
}