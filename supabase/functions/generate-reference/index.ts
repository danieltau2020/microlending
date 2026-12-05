import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization')!;
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { global: { headers: { Authorization: authHeader } } });
  const { data, error } = await supabase.rpc('generate_payment_reference');
  if (error) return new Response(error.message, { status: 500 });
  return new Response(JSON.stringify({ reference: data }), { headers: { 'Content-Type': 'application/json' } });
});