import { format, formatDistanceToNow, parseISO } from 'date-fns';

export const kina = (n) => {
  const v = Number(n || 0);
  return 'PGK ' + v.toLocaleString('en-PG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const shortDate = (d) => d ? format(parseISO(String(d)), 'dd MMM yyyy') : '—';
export const longDate  = (d) => d ? format(parseISO(String(d)), 'EEEE, dd MMMM yyyy') : '—';
export const dayMonth  = (d) => d ? format(parseISO(String(d)), 'dd MMM') : '—';
export const relative  = (d) => d ? formatDistanceToNow(parseISO(String(d)), { addSuffix: true }) : '';
export const initials  = (name) => (name || '?').split(' ').map(s => s[0]).slice(0,2).join('').toUpperCase();