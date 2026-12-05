import { useOrg } from '../context/OrgContext.jsx';
import { PLANS } from '../lib/constants.js';
import { Button, Card } from './ui.jsx';
import { useNavigate } from 'react-router-dom';
import { isPast, parseISO } from 'date-fns';

export default function Paywall() {
  const { org } = useOrg();
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-3xl py-12">
      <Card className="text-center">
        <h2 className="text-2xl font-bold text-slate-900">Your trial has ended</h2>
        <p className="mt-2 text-slate-600">Subscribe to keep managing your dinau business. Your data is safe and waiting.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {Object.entries(PLANS).map(([k, p]) => (
            <div key={k} className="rounded-xl border border-slate-200 p-4 text-left">
              <div className="font-semibold">{p.name}</div>
              <div className="mt-1 text-2xl font-bold text-brand-600">PGK {p.price.toFixed(2)}</div>
              <div className="text-xs text-slate-500">per month</div>
              <ul className="mt-3 space-y-1 text-sm text-slate-600">
                <li>• {p.customerLimit === Infinity ? 'Unlimited' : p.customerLimit} customers</li>
                <li>• {p.userLimit === Infinity ? 'Unlimited' : p.userLimit} users</li>
                {p.pdf && <li>• PDF exports</li>}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => nav('/app/settings/billing')}>Choose a plan</Button>
          <Button variant="secondary" onClick={() => nav('/')}>Back to home</Button>
        </div>
      </Card>
    </div>
  );
}