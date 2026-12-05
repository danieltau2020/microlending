import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Card, Button, Spinner } from '../components/ui.jsx';
import { kina } from '../lib/format.js';
import { agingReportPdf, profitLossPdf } from '../lib/pdf.js';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Download, FileSpreadsheet } from 'lucide-react';

export default function Reports() {
  const { org } = useOrg();
  const [fin, setFin] = useState(null);
  const [aging, setAging] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: f } = await supabase.from('v_org_financials').select('*').eq('org_id', org.id).maybeSingle();
      setFin(f);
      const { data: loans } = await supabase.from('loans').select('*, customers(full_name)')
        .eq('org_id', org.id).in('status', ['active','overdue']);
      const today = new Date();
      const rows = (loans || []).filter(l => l.balance > 0).map(l => {
        const due = new Date(l.due_date);
        const days = due < today ? Math.floor((today - due) / 86400000) : 0;
        return { customer_name: l.customers?.full_name, loan_number: l.loan_number, due_date: l.due_date, days_late: days, balance: l.balance };
      }).sort((a,b) => b.days_late - a.days_late);
      setAging(rows);
      setLoading(false);
    })();
  }, [org]);

  if (loading) return <Spinner />;

  const grossInterest = fin?.total_interest_collected || 0;
  const expenses = fin?.total_expenses || 0;
  const badDebt = fin?.total_bad_debt || 0;
  const netProfit = grossInterest - expenses;

  const plRows = [
    ['Gross interest collected', kina(grossInterest)],
    ['Less: Broker commissions', kina(0)],
    ['Less: Bank/transfer fees', kina(0)],
    ['Less: Airtime / data', kina(0)],
    ['Less: Bad debt write-offs', kina(badDebt)],
    ['Net Profit', kina(netProfit)]
  ];

  const agingBuckets = [
    { bucket: 'Current', count: aging.filter(r => r.days_late === 0).length, amount: aging.filter(r => r.days_late === 0).reduce((s,r)=>s+Number(r.balance),0) },
    { bucket: '1–14 days', count: aging.filter(r => r.days_late > 0 && r.days_late <= 14).length, amount: aging.filter(r => r.days_late > 0 && r.days_late <= 14).reduce((s,r)=>s+Number(r.balance),0) },
    { bucket: '15–30 days', count: aging.filter(r => r.days_late > 14 && r.days_late <= 30).length, amount: aging.filter(r => r.days_late > 14 && r.days_late <= 30).reduce((s,r)=>s+Number(r.balance),0) },
    { bucket: '30+ days', count: aging.filter(r => r.days_late > 30).length, amount: aging.filter(r => r.days_late > 30).reduce((s,r)=>s+Number(r.balance),0) }
  ];

  const exportCsv = () => {
    const header = 'Customer,Loan,Due,Days Late,Balance\n';
    const body = aging.map(r => `"${r.customer_name}","${r.loan_number}","${r.due_date}",${r.days_late},${r.balance}`).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'aging-report.csv';
    a.click();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <p className="text-sm text-slate-500">Profit & loss, aging, and capital pool.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Gross Interest" value={kina(grossInterest)} tone="green" />
        <Kpi label="Total Expenses" value={kina(expenses)} tone="amber" />
        <Kpi label="Bad Debt" value={kina(badDebt)} tone="red" />
        <Kpi label="Net Profit" value={kina(netProfit)} tone="blue" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Profit & Loss</h3>
            <Button size="sm" variant="secondary" onClick={() => profitLossPdf({ org: { business_name: org?.name }, rows: plRows })}><Download className="h-4 w-4" /> PDF</Button>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {plRows.map(([k,v], i) => (
                <tr key={i} className={i === plRows.length-1 ? 'border-t-2 border-slate-300 font-bold' : 'border-b border-slate-100'}>
                  <td className="py-2">{k}</td><td className="py-2 text-right">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Collections Aging</h3>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={exportCsv}><FileSpreadsheet className="h-4 w-4" /> CSV</Button>
              <Button size="sm" variant="secondary" onClick={() => agingReportPdf({ org: { business_name: org?.name }, rows: aging })}><Download className="h-4 w-4" /> PDF</Button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={agingBuckets}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="bucket" fontSize={12} /><YAxis fontSize={12} />
              <Tooltip formatter={(v) => kina(v)} />
              <Bar dataKey="amount" fill="#1d55f5" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="border-b text-left text-xs uppercase text-slate-500">
              <th className="py-2">Bucket</th><th className="py-2 text-right">Count</th><th className="py-2 text-right">Amount</th>
            </tr></thead>
            <tbody>
              {agingBuckets.map(b => (
                <tr key={b.bucket} className="border-b border-slate-100">
                  <td className="py-2">{b.bucket}</td>
                  <td className="py-2 text-right">{b.count}</td>
                  <td className="py-2 text-right font-medium">{kina(b.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card>
        <h3 className="mb-3 font-semibold">Capital Pool & Cash Flow</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <Kpi label="Capital Injected" value={kina(fin?.total_capital_in)} />
          <Kpi label="Total Disbursed" value={kina(fin?.total_disbursed)} />
          <Kpi label="Principal Repaid" value={kina(fin?.total_principal_repaid)} />
          <Kpi label="Interest Collected" value={kina(fin?.total_interest_collected)} />
          <Kpi label="Profit Withdrawn" value={kina(fin?.total_withdrawn)} />
          <Kpi label="Bad Debt" value={kina(fin?.total_bad_debt)} />
        </div>
      </Card>
    </div>
  );
}

function Kpi({ label, value, tone }) {
  const tones = { green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700', blue: 'bg-brand-50 text-brand-700' };
  return (
    <Card>
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 inline-block rounded px-2 py-1 text-lg font-bold ${tones[tone] || 'text-slate-900'}`}>{value}</div>
    </Card>
  );
}