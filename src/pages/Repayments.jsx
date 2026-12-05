import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useOrg } from '../context/OrgContext.jsx';
import { Card, Table, Spinner } from '../components/ui.jsx';
import { kina, shortDate } from '../lib/format.js';

export default function Repayments() {
  const { org } = useOrg();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('repayments')
        .select('*, loans!inner(loan_number, customer_id, customers(full_name))')
        .eq('org_id', org.id)
        .order('recorded_at', { ascending: false });
      setRows(data || []);
      setLoading(false);
    })();
  }, [org]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Repayments</h1>
        <p className="text-sm text-slate-500">{rows.length} transactions</p>
      </div>
      <Card>
        <Table
          columns={[
            { key: 'recorded_at', label: 'Date', render: r => shortDate(r.recorded_at) },
            { key: 'customer', label: 'Customer', render: r => r.loans?.customers?.full_name },
            { key: 'loan', label: 'Loan', render: r => r.loans?.loan_number },
            { key: 'method', label: 'Method', render: r => r.method.replace('_',' ') },
            { key: 'reference', label: 'Reference' },
            { key: 'amount', label: 'Amount', render: r => <span className="font-semibold text-emerald-600">{kina(r.amount)}</span> }
          ]}
          rows={rows}
          empty={<div className="py-10 text-center text-sm text-slate-500">No repayments yet.</div>}
        />
      </Card>
    </div>
  );
}