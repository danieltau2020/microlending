import { supabase } from './supabase.js';
export async function sendTransactionalEmail({ to, subject, html }) {
  const { error } = await supabase.functions.invoke('send-email', { body: { to, subject, html } });
  if (error) throw error;
}