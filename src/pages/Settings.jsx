import { useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { useOrg } from '../context/OrgContext.jsx';
import { supabase } from '../lib/supabase.js';
import { Card, Button, Input, Spinner } from '../components/ui.jsx';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Building2, Users, CreditCard, Bell } from 'lucide-react';
import Billing from './settings/Billing.jsx';
import Team from './settings/Team.jsx';
import { friendlyError } from '@/lib/errors.js';

const TABS = [
  { to: '/app/settings', label: 'Business', icon: Building2, end: true },
  { to: '/app/settings/team', label: 'Team', icon: Users },
  { to: '/app/settings/billing', label: 'Billing', icon: CreditCard },
  { to: '/app/settings/notifications', label: 'Notifications', icon: Bell }
];

export default function Settings() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-slate-500">Configure your business, team, billing, and reminders.</p>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => `inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium ${isActive ? 'border-brand-500 text-brand-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
            <t.icon className="h-4 w-4" /> {t.label}
          </NavLink>
        ))}
      </div>
      <Routes>
        <Route index element={<Business />} />
        <Route path="team" element={<Team />} />
        <Route path="billing" element={<Billing />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/app/settings" replace />} />
      </Routes>
    </div>
  );
}

function Business() {
  const { org, settings, setSettings } = useOrg();
  const { register, handleSubmit } = useForm({ values: settings || {} });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    const { error } = await supabase.from('settings').upsert({ org_id: org.id, ...data, updated_at: new Date().toISOString() });
    setLoading(false);
    if (error) return toast.error(friendlyError($1));
    setSettings({ ...settings, ...data });
    toast.success('Settings saved.');
  };

  if (!settings) return <Spinner />;

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
        <Input label="Business name" {...register('business_name')} />
        <Input label="Phone" {...register('business_phone')} />
        <Input label="Address" {...register('business_address')} />
        <Input label="Currency" defaultValue="PGK" disabled />
        <Input label="Default interest rate (%)" type="number" {...register('default_interest_rate')} />
        <Input label="Default loan term (days)" type="number" {...register('default_loan_term_days')} />
        <Input label="Grace period (days)" type="number" {...register('grace_period_days')} />
        <Input label="Late fee rate (%)" type="number" {...register('late_fee_rate')} />
        <div className="md:col-span-2 flex justify-end"><Button type="submit" loading={loading}>Save</Button></div>
      </form>
    </Card>
  );
}

function Notifications() {
  const { org, settings, setSettings } = useOrg();
  const { register, handleSubmit } = useForm({ values: settings || {} });
  const [loading, setLoading] = useState(false);
  const onSubmit = async (data) => {
    setLoading(true);
    await supabase.from('settings').upsert({ org_id: org.id, ...data, updated_at: new Date().toISOString() });
    setLoading(false);
    setSettings({ ...settings, ...data });
    toast.success('Notification settings saved.');
  };
  if (!settings) return <Spinner />;
  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('whatsapp_enabled')} /> Enable WhatsApp reminders
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('sms_enabled')} /> Enable SMS reminders
        </label>
        <Input label="Days before payday to remind" type="number" {...register('reminder_days_before')} />
        <div className="md:col-span-2 flex justify-end"><Button type="submit" loading={loading}>Save</Button></div>
      </form>
    </Card>
  );
}