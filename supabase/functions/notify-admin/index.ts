import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendEmail } from '../_shared/email.ts';

Deno.serve(async (req) => {
  const { payment_id, org_name, reference, amount, plan_tier } = await req.json();
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: admins } = await supabase.from('platform_admins').select('email');
  const { data: settings } = await supabase.from('platform_settings').select('*').single();
  const appUrl = Deno.env.get('APP_URL') || 'https://yourapp.netlify.app';

  for (const admin of admins || []) {
    await sendEmail({
      to: admin.email,
      subject: `New payment to verify — ${reference} (PGK ${amount})`,
      html: `
        <h2>New subscription payment submitted</h2>
        <table style="font-family:sans-serif;border-collapse:collapse">
          <tr><td style="padding:6px 12px"><b>Organization</b></td><td>${org_name}</td></tr>
          <tr><td style="padding:6px 12px"><b>Reference</b></td><td><code>${reference}</code></td></tr>
          <tr><td style="padding:6px 12px"><b>Plan</b></td><td>${plan_tier}</td></tr>
          <tr><td style="padding:6px 12px"><b>Amount</b></td><td>PGK ${amount}</td></tr>
        </table>
        <p><a href="${appUrl}/admin" style="background:#1d55f5;color:white;padding:10px 20px;text-decoration:none;border-radius:6px">Verify payment</a></p>
      `
    });
  }
  return new Response('ok');
});