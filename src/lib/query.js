import { supabase } from './supabase.js';

export async function currentOrg() {
  const { data: m } = await supabase
    .from('organization_members').select('org_id, role, organizations(*)').limit(1).maybeSingle();
  return m;
}

export async function dashboardStats(orgId) {
  const { data: loans } = await supabase
    .from('loans').select('principal, balance, total_due, total_paid, status, due_date')
    .eq('org_id', orgId);

  const active = (loans || []).filter(l => ['active','overdue'].includes(l.status));
  const cashOnHand = (loans || []).filter(l => l.status === 'paid')
    .reduce((s,l) => s + Number(l.total_paid), 0);
  const principalOut = active.reduce((s,l) => s + Number(l.principal), 0);
  const expectedInterest = active.reduce((s,l) => s + (Number(l.total_due) - Number(l.principal)), 0);
  const overdueBalance = active.filter(l => new Date(l.due_date) < new Date())
    .reduce((s,l) => s + Number(l.balance), 0);

  const today = new Date().toISOString().slice(0,10);
  const dueToday = active.filter(l => l.due_date === today);
  const overdue = active.filter(l => l.due_date < today);

  return { cashOnHand, principalOut, expectedInterest, overdueBalance, dueToday, overdue, totalLoans: active.length };
}

export async function portfolioHealth(orgId) {
  const { data } = await supabase.from('v_portfolio_health').select('*').eq('org_id', orgId).maybeSingle();
  return data || { on_time:0, late_1_14:0, late_15_30:0, overdue_30_plus:0, total_outstanding:0, total_overdue:0 };
}