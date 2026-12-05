import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendEmail } from '../_shared/email.ts';

Deno.serve(async () => {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: loans } = await supabase
    .from('loans').select('*, customers(full_name, email), organizations(name)')
    .eq('status', 'active');

  for (const loan of loans || []) {
    if (!loan.customers?.email) continue;
    await sendEmail({
      to: loan.customers.email,
      subject: `Payment Reminder — ${loan.organizations.name}`,
      html: `<p>Kia ora ${loan.customers.full_name},</p>
             <p>Your loan of <b>PGK ${loan.principal}</b> is due on <b>${loan.due_date}</b>.</p>
             <p>Outstanding: <b>PGK ${loan.balance}</b></p>`
    });
  }
  return new Response('ok');
});