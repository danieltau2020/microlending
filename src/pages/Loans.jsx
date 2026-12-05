import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Card, Button, Badge, Table, Empty, Spinner } from '../components/ui.jsx';
import { Plus, FileText } from 'lucide-react';
import { kina, shortDate } from '../lib/format.js';

export default function Loans() {
  const { org } = useOrg();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const nav = useNavigate();

  const load = async () => {
    setLoading(true);
    let q = supabase.from('loans').select('*, customers(full_name, phone)').eq('org_id', org.id).order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    const { data } = await q;
    setLoans(data || []);
    setLoading(false);
  };
  useEffect(() => { if (org) load(); }, [org, status]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Loans</h1>
          <p className="text-sm text-slate-500">{loans.length} total</p>
        </div>
        <Link to="/app/loans/new"><Button><Plus className="h-4 w-4" /> New Loan</Button></Link>
      </div>

      <Card>
        <div className="mb-4 flex gap-2">
          {['','pending','active','overdue','paid','defaulted'].map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${status===s ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
        <Table
          columns={[
            { key: 'loan_number', label: 'Loan #', render: r => <span className="font-mono text-xs">{r.loan_number}</span> },
            { key: 'customer', label: 'Customer', render: r => r.customers?.full_name },
            { key: 'principal', label: 'Principal', render: r => kina(r.principal) },
            { key: 'balance', label: 'Balance', render: r => kina(r.balance) },
            { key: 'due_date', label: 'Due', render: r => shortDate(r.due_date) },
            { key: 'status', label: 'Status', render: r => (
              <Badge tone={r.status==='paid'?'green':r.status==='overdue'?'red':r.status==='defaulted'?'red':'blue'}>{r.status}</Badge>
            )}
          ]}
          rows={loans}
          onRowClick={r => nav(`/app/loans/${r.id}`)}
          empty={<Empty icon={FileText} title="No loans yet" description="Create your first loan." action={<Link to="/app/loans/new"><Button><Plus className="h-4 w-4" /> New Loan</Button></Link>} />}
        />
      </Card>
    </div>
  );
}