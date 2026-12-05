import { forwardRef } from 'react';
import clsx from 'clsx';
import { Loader2, X } from 'lucide-react';

export const Button = forwardRef(({ variant = 'primary', size = 'md', loading, className, children, ...p }, ref) => {
  const variants = {
    primary: 'bg-brand-500 hover:bg-brand-600 text-white',
    secondary: 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700',
    ghost: 'hover:bg-slate-100 text-slate-700',
    danger: 'bg-red-500 hover:bg-red-600 text-white',
    success: 'bg-emerald-500 hover:bg-emerald-600 text-white'
  };
  const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-5 py-2.5 text-base' };
  return (
    <button ref={ref} disabled={loading || p.disabled}
      className={clsx('inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:opacity-60', variants[variant], sizes[size], className)} {...p}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export const Input = forwardRef(({ label, error, className, ...p }, ref) => (
  <label className="block">
    {label && <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>}
    <input ref={ref} className={clsx('w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100', error && 'border-red-400', className)} {...p} />
    {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
  </label>
));

export const Select = forwardRef(({ label, children, className, ...p }, ref) => (
  <label className="block">
    {label && <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>}
    <select ref={ref} className={clsx('w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100', className)} {...p}>
      {children}
    </select>
  </label>
));

export const Textarea = forwardRef(({ label, className, ...p }, ref) => (
  <label className="block">
    {label && <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>}
    <textarea ref={ref} className={clsx('w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100', className)} rows={3} {...p} />
  </label>
));

export const Card = ({ className, children, ...p }) => (
  <div className={clsx('rounded-xl border border-slate-200 bg-white p-5 shadow-sm', className)} {...p}>{children}</div>
);

export const Badge = ({ tone = 'slate', children }) => {
  const tones = {
    slate: 'bg-slate-100 text-slate-700', green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700', red: 'bg-red-100 text-red-700',
    blue: 'bg-brand-100 text-brand-700', purple: 'bg-purple-100 text-purple-700'
  };
  return <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
};

export const Modal = ({ open, onClose, title, children, footer, size = 'md' }) => {
  if (!open) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div className={clsx('w-full rounded-xl bg-white shadow-xl', sizes[size])} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded p-1 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
};

export const Empty = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    {Icon && <div className="mb-3 rounded-full bg-slate-100 p-4"><Icon className="h-8 w-8 text-slate-400" /></div>}
    <h3 className="text-base font-semibold text-slate-700">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Spinner = () => (
  <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand-500" /></div>
);

export const Table = ({ columns, rows, onRowClick, empty }) => {
  if (!rows || rows.length === 0) return empty || <Empty title="No records" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            {columns.map(c => <th key={c.key} className="px-3 py-2 font-medium">{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || i} onClick={() => onRowClick?.(r)}
              className={clsx('border-b border-slate-100 hover:bg-slate-50', onRowClick && 'cursor-pointer')}>
              {columns.map(c => <td key={c.key} className="px-3 py-3">{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};