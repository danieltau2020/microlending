import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, FileText, Receipt, BarChart3, Settings, LogOut, Menu, X, Wallet, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useOrg } from '../context/OrgContext.jsx';
import { initials } from '../lib/format.js';
import clsx from 'clsx';

const NAV = [
  { to: '/app', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/app/customers', icon: Users, label: 'Customers' },
  { to: '/app/loans', icon: FileText, label: 'Loans' },
  { to: '/app/repayments', icon: Receipt, label: 'Repayments' },
  { to: '/app/reports', icon: BarChart3, label: 'Reports' },
  { to: '/app/settings', icon: Settings, label: 'Settings' }
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const { org } = useOrg();
  const nav = useNavigate();

  const handleSignOut = async () => { await signOut(); nav('/'); };

  const Sidebar = ({ mobile = false }) => (
    <aside className={clsx('flex h-full w-64 flex-col border-r border-slate-200 bg-white', mobile && 'fixed inset-y-0 left-0 z-40')}>
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white"><Wallet className="h-5 w-5" /></div>
        <div>
          <div className="text-sm font-bold text-slate-900">Micro Lending</div>
          <div className="text-xs text-slate-500">{org?.name || 'Dinau Manager'}</div>
        </div>
        {mobile && <button onClick={() => setOpen(false)} className="ml-auto"><X className="h-5 w-5" /></button>}
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => mobile && setOpen(false)}
            className={({ isActive }) => clsx('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50')}>
            <n.icon className="h-4 w-4" />{n.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {initials(profile?.full_name || user?.email)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-slate-900">{profile?.full_name || user?.email}</div>
            <div className="truncate text-xs text-slate-500">{user?.email}</div>
          </div>
        </div>
        <button onClick={handleSignOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-slate-50">
      <div className="hidden md:block"><Sidebar /></div>
      {open && <div className="md:hidden"><Sidebar mobile /></div>}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-6">
          <button onClick={() => setOpen(true)} className="md:hidden"><Menu className="h-5 w-5" /></button>
          <div className="flex-1" />
          <button className="relative rounded-lg p-2 hover:bg-slate-100"><Bell className="h-5 w-5 text-slate-600" /></button>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}