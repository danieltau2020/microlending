import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { Card, Badge, Button, Spinner } from '../components/ui.jsx';
import { kina, shortDate } from '../lib/format.js';
import { ArrowLeft, Phone, MessageCircle, Building2, MapPin, FileText } from 'lucide-react';

export default function CustomerProfile() {
  const { id } = useParams();
  const [c, setC] = useState(null);
  const [loans, setLoans] = useState([]);

  useEffect(() => {
    (async () => {
      const { data: cust } = await supabase.from('customers').select('*').eq('id', id).single();
      setC(cust);
      const { data: l } = await supabase.from('loans').select('*').eq('customer_id', id).order('created_at', { ascending: false });
      setLoans(l || []);
    })();
  }, [id]);

  if (!c) return <Spinner />;

  return (
    <div className="space-y-5">
      <Link to="/app/customers" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Back to customers
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{c.full_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              {c.phone && <span className="inline-flex items-center gap-1"><Phone className="h-4 w-4" /> {c.phone}</span>}
              {c.employer && <span className="inline-flex items-center gap-1"><Building2 className="h-4 w-4" /> {c.employer}</span>}
              {c.suburb && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {c.suburb}</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <Badge tone={c.trust_tier === 'vip' ? 'purple' : c.trust_tier === 'blacklisted' ? 'red' : c.trust_tier === 'trusted' ? 'blue' : 'slate'}>{c.trust_tier}</Badge>
            <a href={`tel:${c.phone}`} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"><Phone className="h-4 w-4" /></a>
            <a href={`https://wa.me/${(c.phone||'').replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"><MessageCircle className="h-4 w-4 text-emerald-600" /></a>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-4">
          <MiniStat label="Lifetime Borrowed" value={kina(c.lifetime_borrowed)} />
          <MiniStat label="Lifetime Repaid" value={kina(c.lifetime_repaid)} />
          <MiniStat label="Defaults" value={c.defaults_count} />
          <MiniStat label="Active Loans" value={loans.filter(l => ['active','overdue'].includes(l.status)).length} />
        </div>
      </Card>

      // Add this after the MiniStat grid, before the Loan History card
      {(c.bank_name || c.bank_account_number) && (
        <Card>
          <h3 className="mb-3 font-semibold">Bank Account Details</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Bank</div>
              <div className="mt-1 font-semibold text-slate-900">
                {c.bank_name === 'bsp' ? 'BSP' : c.bank_name === 'credit_bank' ? 'Credit Bank' : c.bank_name === 'kina_bank' ? 'Kina Bank' : c.bank_name === 'tisa_bank' ? 'Tisa Bank' : c.bank_name === 'pngbc' ? 'PNG Banking Corp' : c.bank_name || '—'}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Branch Code / BSB</div>
              <div className="mt-1 font-mono font-semibold text-slate-900">{c.bank_branch || '—'}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Account Number</div>
              <div className="mt-1 font-mono font-semibold text-slate-900">{c.bank_account_number || '—'}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Account Name</div>
              <div className="mt-1 font-semibold text-slate-900">{c.bank_account_name || '—'}</div>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Loan History</h3>
          <Link to={`/app/loans/new?customer=${id}`}><Button size="sm"><FileText className="h-4 w-4" /> New Loan</Button></Link>
        </div>
        {loans.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">Loan #</th><th className="px-3 py-2">Principal</th>
                <th className="px-3 py-2">Balance</th><th className="px-3 py-2">Due</th>
                <th className="px-3 py-2">Status</th>
              </tr></thead>
              <tbody>
                {loans.map(l => (
                  <tr key={l.id} className="border-b border-slate-100">
                    <td className="px-3 py-2 font-medium">{l.loan_number}</td>
                    <td className="px-3 py-2">{kina(l.principal)}</td>
                    <td className="px-3 py-2">{kina(l.balance)}</td>
                    <td className="px-3 py-2">{shortDate(l.due_date)}</td>
                    <td className="px-3 py-2"><Badge tone={l.status === 'paid' ? 'green' : l.status === 'overdue' ? 'red' : 'blue'}>{l.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="py-8 text-center text-sm text-slate-500">No loans yet.</div>}
      </Card>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-bold text-slate-900">{value}</div>
    </div>
  );
}