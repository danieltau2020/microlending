import { supabase } from './supabase.js';

export async function fetchBankDetails() {
  const { data, error } = await supabase.from('platform_settings').select('*').single();
  if (error) throw error;
  return data;
}

export async function generateReference() {
  const { data, error } = await supabase.functions.invoke('generate-reference');
  if (error) throw error;
  return data.reference;
}

export async function uploadReceipt({ orgId, key, file }) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${orgId}/${key}.${ext}`;
  const { error } = await supabase.storage
    .from('receipts')
    .upload(path, file, { upsert: true });
  if (error) throw error;
  return path;
}

export async function submitPayment({ orgId, planTier, amount, reference, bankUsed, payerName, receiptPath, notes }) {
  const { data, error } = await supabase.from('subscription_payments').insert({
    org_id: orgId, plan_tier: planTier, amount, reference,
    bank_used: bankUsed, payer_name: payerName, receipt_url: receiptPath, notes
  }).select().single();
  if (error) throw error;
  return data;
}

export async function notifyAdmin({ paymentId, orgName, reference, amount, planTier }) {
  await supabase.functions.invoke('notify-admin', {
    body: { payment_id: paymentId, org_name: orgName, reference, amount, plan_tier }
  });
}

export async function getReceiptUrl(path) {
  if (!path) return null;
  const { data } = await supabase.storage.from('receipts').createSignedUrl(path, 3600);
  return data?.signedUrl;
}

export async function listPendingPayments() {
  const { data, error } = await supabase
    .from('subscription_payments')
    .select('*, organizations(name)')
    .eq('status', 'pending')
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function approvePayment(paymentId) {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.rpc('approve_payment', { p_payment_id: paymentId, p_admin_id: user.id });
  if (error) throw error;
}

export async function rejectPayment(paymentId, reason) {
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.rpc('reject_payment', { p_payment_id: paymentId, p_admin_id: user.id, p_reason: reason });
  if (error) throw error;
}

export async function checkIsPlatformAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from('platform_admins').select('id').eq('email', user.email).maybeSingle();
  return !!data;
}