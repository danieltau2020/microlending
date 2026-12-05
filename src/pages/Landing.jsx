import { Link } from 'react-router-dom';
import { Button, Card } from '../components/ui.jsx';
import { Wallet, Shield, BarChart3, MessageCircle, FileText, Users } from 'lucide-react';
import { PLANS } from '../lib/constants.js';

export default function Landing() {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white"><Wallet className="h-5 w-5" /></div>
            <div><div className="text-sm font-bold">Micro Lending</div><div className="text-xs text-slate-500">Dinau Business Manager</div></div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/signin"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/signup"><Button>Start free trial</Button></Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
          Built for Papua New Guinea's informal sector
        </div>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 md:text-6xl">
          Run a profitable <span className="text-brand-500">dinau</span> business — without the paperwork.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          Track customers, loans, repayments, and payday collections in one place. Pay via BSP or Credit Bank — no credit card needed.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/signup"><Button size="lg">Start 14-day free trial</Button></Link>
          <a href="#pricing"><Button size="lg" variant="secondary">See pricing</Button></a>
        </div>
        <p className="mt-3 text-xs text-slate-500">No credit card required • Pay via bank transfer</p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Everything you need to lend with confidence</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { icon: Users, title: 'Customer 360', desc: 'Full borrower profiles with trust tiers, employer pay cycles, and lifetime history.' },
            { icon: FileText, title: 'Loan Origination', desc: 'Flat or reducing interest, payday-aligned due dates, digital signatures.' },
            { icon: BarChart3, title: 'Reports & P&L', desc: 'Profit & loss, aging, capital pool — export to PDF or CSV.' },
            { icon: MessageCircle, title: 'WhatsApp Reminders', desc: 'Auto-remind borrowers 2 days before payday, on payday, and when late.' },
            { icon: Shield, title: 'Bank-grade Security', desc: 'Row-level security ensures your data stays yours. Always.' },
            { icon: Wallet, title: 'Bank Transfer Payments', desc: 'Pay via BSP or Credit Bank — no credit card needed.' }
          ].map((f, i) => (
            <Card key={i}>
              <div className="mb-3 inline-flex rounded-lg bg-brand-50 p-2 text-brand-600"><f.icon className="h-5 w-5" /></div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Simple, honest pricing</h2>
        <p className="mt-3 text-center text-slate-600">Start free for 14 days. Pay via bank transfer when ready.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {Object.entries(PLANS).map(([k, p]) => (
            <Card key={k} className={k === 'professional' ? 'ring-2 ring-brand-500' : ''}>
              {k === 'professional' && <div className="mb-2 inline-block rounded-full bg-brand-500 px-2 py-0.5 text-xs font-medium text-white">Most popular</div>}
              <h3 className="text-xl font-bold">{p.name}</h3>
              <div className="mt-2 text-4xl font-extrabold">PGK {p.price.toFixed(2)}<span className="text-base font-medium text-slate-500">/mo</span></div>
              <ul className="mt-5 space-y-2 text-sm text-slate-600">
                <li>• {p.customerLimit === Infinity ? 'Unlimited' : p.customerLimit} customers</li>
                <li>• {p.userLimit === Infinity ? 'Unlimited' : p.userLimit} users</li>
                {p.pdf && <li>• PDF exports</li>}
                {k === 'enterprise' && <li>• Priority support</li>}
              </ul>
              <Link to="/signup"><Button className="mt-6 w-full">Start free trial</Button></Link>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-brand-500 py-16 text-white">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-3xl font-bold">Ready to grow your dinau business?</h2>
          <p className="mt-3 text-brand-100">Join hundreds of PNG lenders running smarter operations.</p>
          <Link to="/signup"><Button size="lg" variant="secondary" className="mt-6">
            Start free trial
          </Button></Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        © 2026 Micro Lending • Made for Papua New Guinea
      </footer>
    </div>
  );
}