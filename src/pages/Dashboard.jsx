import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOrg } from '../context/OrgContext.jsx';
import { dashboardStats, portfolioHealth } from '../lib/query.js';
import { kina, shortDate } from '../lib/format.js';
import { GOV_PAY_WEEKS_2026 } from '../lib/constants.js';
import { Card, Badge, Button, Spinner } from '../components/ui.jsx';
import { Wallet, TrendingUp, AlertTriangle, Phone, MessageCircle } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from '../lib/supabase.js';
import { format, addDays, parseISO } from 'date-fns';
import { listPendingLoanTransfers } from '../lib/loan-transfers.js';

const COLORS = ['#1d55f5', '#f59e0b', '#ef4444', '#64748b'];

export default function Dashboard() {
  const { org } = useOrg();
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [recent, setRecent] = useState([]);
  const [pendingTransfers, setPendingTransfers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!org) return;
    (async () => {
      const [s, h, { data: r }, { data: recentLoans }, pt] = await Promise.all([
        dashboardStats(org.id),
        portfolioHealth(org.id),
        supabase.from('repayments').select('amount, recorded_at, loans!inner(customer_id, customers(full_name))').eq('org_id', org.id).order('recorded_at', { ascending: false }).limit(5),
        supabase.from('loans').select('*').eq('org_id', org.id).order('created_at', { ascending: false }).limit(5),
        listPendingLoanTransfers(org.id)
      ]);
      setStats(s); setHealth(h); setRecent(r || []);
      setPendingTransfers(pt);
      setLoading(false);
    })();
  }, [org]);

  if (loading || !stats) return <Spinner />;

  const today = new Date();
  const upcoming = GOV_PAY_WEEKS_2026.map(d => parseISO(d)).filter(d => d >= today && d <= addDays(today, 30));

  const pieData = [
    { name: 'On Time', value: health.on_time },
    { name: '1–14 Days Late', value: health.late_1_14 },
    { name: '15–30 Days Late', value: health.late_15_30 },
    { name: '30+ Days Default', value: health.overdue_30_plus }
  ].filter(d => d.value > 0);

  const barData = upcoming.slice(0, 6).map(d => ({ date: format(d, 'dd MMM'), expected: 0 }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Today's snapshot of your dinau business.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Wallet} label="Cash on Hand" value={kina(stats.cashOnHand)} tone="blue" />
        <StatCard icon={TrendingUp} label="Principal Out on Loan" value={kina(stats.principalOut)} tone="purple" />
        <StatCard icon={TrendingUp} label="Expected Interest Profit" value={kina(stats.expectedInterest)} tone="green" />
        <StatCard icon={AlertTriangle} label="Total Overdue" value={kina(stats.overdueBalance)} tone="red" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Portfolio Health</h3>
          {pieData.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend /><Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="py-10 text-center text-sm text-slate-500">No active loans yet.</div>}
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Upcoming Pay Weeks</h3>
          {upcoming.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={barData}>
                <XAxis dataKey="date" fontSize={12} /><YAxis fontSize={12} /><Tooltip />
                <Bar dataKey="expected" fill="#1d55f5" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="py-10 text-center text-sm text-slate-500">No paydays in next 30 days.</div>}
        </Card>
      </div>

      {pendingTransfers.length > 0 && (
        <Card>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">Pending Bank Transfer Verifications ({pendingTransfers.length})</h3>
          <div className="space-y-2">
            {pendingTransfers.slice(0, 5).map(t => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2 text-sm">
                <div>
                  <div className="font-medium">{t.loans?.customers?.full_name}</div>
                  <div className="text-xs text-slate-500">
                    {t.type === 'repayment' ? 'Repayment' : 'Disbursement'} • PGK {Number(t.amount).toFixed(2)} • <code className="font-mono">{t.reference}</code>
                  </div>
                </div>
                <Link to={`/app/loans/${t.loan_id}`}>
                  <Button size="sm" variant="secondary">Verify</Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <ActionList title="Loans Due Today" items={stats.dueToday} empty="No loans due today." />
        <ActionList title="Pending Disbursements" items={[]} empty="No pending disbursements." />
        <ActionList title="Overdue Follow-Ups" items={stats.overdue.slice(0,5)} empty="All customers are on time!" />
      </div>

      <Card>
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Recent Repayments</h3>
        {recent.length ? (
          <ul className="divide-y divide-slate-100">
            {recent.map((r, i) => (
              <li key={i} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <div className="font-medium text-slate-800">{r.loans?.customers?.full_name || 'Customer'}</div>
                  <div className="text-xs text-slate-500">{format(parseISO(r.recorded_at), 'dd MMM yyyy, HH:mm')}</div>
                </div>
                <div className="font-semibold text-emerald-600">{kina(r.amount)}</div>
              </li>
            ))}
          </ul>
        ) : <div className="py-6 text-center text-sm text-slate-500">No repayments yet.</div>}
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  const tones = { blue: 'bg-brand-50 text-brand-600', green: 'bg-emerald-50 text-emerald-600', red: 'bg-red-50 text-red-600', purple: 'bg-purple-50 text-purple-600' };
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tones[tone]}`}><Icon className="h-5 w-5" /></div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
          <div className="mt-0.5 text-xl font-bold text-slate-900">{value}</div>
        </div>
      </div>
    </Card>
  );
}

function ActionList({ title, items, empty }) {
  return (
    <Card>
      <h3 className="mb-3 text-sm font-semibold text-slate-700">{title}</h3>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((it, i) => (
            <li key={i} className="flex items-center justify-between rounded-lg border border-slate-100 p-2 text-sm">
              <div>
                <div className="font-medium">{it.customer_name || 'Customer'}</div>
                <div className="text-xs text-slate-500">{kina(it.balance)} • due {shortDate(it.due_date)}</div>
              </div>
              <div className="flex gap-1">
                <a href={`tel:${it.customer_phone}`} className="rounded p-1.5 hover:bg-slate-100"><Phone className="h-4 w-4 text-slate-600" /></a>
                <a href={`https://wa.me/${(it.customer_phone||'').replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="rounded p-1.5 hover:bg-slate-100"><MessageCircle className="h-4 w-4 text-emerald-600" /></a>
              </div>
            </li>
          ))}
        </ul>
      ) : <div className="py-6 text-center text-sm text-slate-500">{empty}</div>}
    </Card>
  );
}