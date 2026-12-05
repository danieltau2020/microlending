-- ============================================================
-- MICRO LENDING SAAS — FULL SCHEMA (PNG BANK TRANSFER EDITION)
-- ============================================================

create extension if not exists "uuid-ossp";

-- 1. PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. ORGANIZATIONS (tenant)
create table public.organizations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique,
  subscription_status text default 'trialing'
    check (subscription_status in ('trialing','active','past_due','canceled')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  plan_tier text default 'starter' check (plan_tier in ('starter','professional','enterprise')),
  settings jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- 3. ORGANIZATION MEMBERS
create table public.organization_members (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner','admin','staff')),
  joined_at timestamptz default now(),
  unique (org_id, user_id)
);
create index idx_org_members_user on public.organization_members(user_id);
create index idx_org_members_org  on public.organization_members(org_id);

-- 4. SETTINGS (singleton per org)
create table public.settings (
  org_id uuid primary key references organizations(id) on delete cascade,
  business_name text, business_phone text, business_address text, logo_url text,
  currency text default 'PGK',
  default_interest_rate numeric default 20,
  default_loan_term_days int default 14,
  grace_period_days int default 2,
  late_fee_rate numeric default 5,
  whatsapp_enabled boolean default false,
  sms_enabled boolean default false,
  reminder_days_before int default 2,
  pay_week_mode text default 'both' check (pay_week_mode in ('gov','private','both')),
  updated_at timestamptz default now()
);

-- 5. CUSTOMERS
create table public.customers (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  full_name text not null,
  phone text, email text, nid_number text,
  employer text, employment_id text, suburb text,
  trust_tier text default 'new' check (trust_tier in ('new','trusted','vip','blacklisted')),
  payslip_url text, nid_photo_url text, notes text,
  referred_by_member_id uuid references organization_members(id),
  guarantor_name text, guarantor_phone text,
  lifetime_borrowed numeric default 0,
  lifetime_repaid numeric default 0,
  defaults_count int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index idx_customers_org on public.customers(org_id);

-- 6. LOANS
create table public.loans (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  loan_number text,
  principal numeric not null,
  interest_rate numeric not null,
  interest_type text default 'flat' check (interest_type in ('flat','reducing')),
  term_days int not null,
  disbursement_date date,
  due_date date,
  total_due numeric not null,
  total_paid numeric default 0,
  balance numeric not null,
  status text default 'pending' check (status in ('pending','active','paid','overdue','defaulted','written_off','rolled_over')),
  collateral_notes text,
  promissory_note_url text,
  signature_url text,
  rollover_count int default 0,
  rollover_fee numeric default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index idx_loans_org on public.loans(org_id);
create index idx_loans_customer on public.loans(customer_id);
create index idx_loans_status on public.loans(status);
create index idx_loans_due on public.loans(due_date);

-- 7. REPAYMENTS
create table public.repayments (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  loan_id uuid not null references loans(id) on delete cascade,
  amount numeric not null,
  method text default 'cash' check (method in ('cash','bsp_transfer','kina_transfer','credit_bank_transfer','other')),
  reference text, receipt_url text,
  recorded_at timestamptz default now(),
  recorded_by uuid references auth.users(id)
);
create index idx_repayments_org on public.repayments(org_id);
create index idx_repayments_loan on public.repayments(loan_id);

-- 8. ROLLOVERS
create table public.rollovers (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  loan_id uuid not null references loans(id) on delete cascade,
  fee numeric not null, new_due_date date not null, reason text,
  created_at timestamptz default now()
);

-- 9. BROKERS
create table public.brokers (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null, phone text,
  commission_rate numeric default 5,
  total_volume numeric default 0, total_commission numeric default 0,
  created_at timestamptz default now()
);

-- 10. EXPENSES
create table public.expenses (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  category text not null check (category in ('broker_commission','bank_fee','airtime','bad_debt','other')),
  amount numeric not null, description text, occurred_on date not null,
  created_at timestamptz default now()
);

-- 11. CAPITAL MOVEMENTS
create table public.capital_movements (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  type text not null check (type in ('injection','disbursement','repayment','profit_withdrawal','interest_collected')),
  amount numeric not null, reference text,
  occurred_at timestamptz default now()
);

-- 12. ORG INVITES
create table public.org_invites (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  email text not null, role text not null default 'staff',
  token text unique not null, expires_at timestamptz not null,
  used_at timestamptz, created_at timestamptz default now()
);

-- ============================================================
-- PLATFORM (SAAS OWNER) TABLES — PNG BANK TRANSFER BILLING
-- ============================================================

-- 13. PLATFORM SETTINGS (singleton — stores YOUR bank details)
create table if not exists public.platform_settings (
  id int primary key default 1 check (id = 1),
  bsp_bank_name text default 'Bank of South Pacific (BSP)',
  bsp_account_name text not null default 'Micro Lending PNG',
  bsp_account_number text not null,
  bsp_branch text,
  credit_bank_name text default 'Credit Bank',
  credit_account_name text not null default 'Micro Lending PNG',
  credit_account_number text not null,
  credit_branch text,
  support_email text default 'support@microlending.pg',
  support_phone text,
  updated_at timestamptz default now()
);
insert into public.platform_settings (bsp_account_number, credit_account_number)
values ('REPLACE_WITH_BSP_NUMBER', 'REPLACE_WITH_CREDIT_BANK_NUMBER')
on conflict (id) do nothing;

-- 14. PLATFORM ADMINS (emails allowed to verify payments)
create table if not exists public.platform_admins (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  created_at timestamptz default now()
);
insert into public.platform_admins (email) values ('REPLACE_WITH_YOUR_EMAIL')
on conflict (email) do nothing;

-- 15. SUBSCRIPTION PAYMENTS
create table public.subscription_payments (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  reference text unique not null,
  plan_tier text not null,
  amount numeric not null,
  bank_used text check (bank_used in ('bsp','credit_bank','kina_bank','other')),
  payer_name text,
  receipt_url text,
  notes text,
  status text not null default 'pending'
    check (status in ('pending','verified','rejected','expired')),
  submitted_at timestamptz default now(),
  verified_at timestamptz,
  verified_by uuid references auth.users(id),
  rejection_reason text,
  subscription_days integer default 30
);
create index idx_subpay_org on public.subscription_payments(org_id);
create index idx_subpay_status on public.subscription_payments(status);
create index idx_subpay_reference on public.subscription_payments(reference);

-- 16. LOAN BANK TRANSFERS (repayments + disbursements via bank)
create table public.loan_bank_transfers (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  loan_id uuid not null references loans(id) on delete cascade,
  type text not null check (type in ('repayment','disbursement')),
  reference text unique not null,
  amount numeric not null,
  bank_used text check (bank_used in ('bsp','credit_bank','kina_bank','other')),
  payer_name text, payer_account text,
  recipient_name text, recipient_account text,
  receipt_url text, notes text,
  status text not null default 'pending'
    check (status in ('pending','verified','rejected')),
  submitted_at timestamptz default now(),
  verified_at timestamptz,
  verified_by uuid references auth.users(id),
  rejection_reason text
);
create index idx_loan_transfers_org on public.loan_bank_transfers(org_id);
create index idx_loan_transfers_loan on public.loan_bank_transfers(loan_id);
create index idx_loan_transfers_status on public.loan_bank_transfers(status);
create index idx_loan_transfers_reference on public.loan_bank_transfers(reference);

-- ============================================================
-- VIEWS
-- ============================================================

create or replace view public.v_portfolio_health as
select
  l.org_id,
  count(*) filter (where l.status = 'active' and l.balance > 0 and l.due_date >= current_date) as on_time,
  count(*) filter (where l.status in ('active','overdue') and l.due_date < current_date and l.due_date >= current_date - 14) as late_1_14,
  count(*) filter (where l.status in ('active','overdue') and l.due_date < current_date - 14 and l.due_date >= current_date - 30) as late_15_30,
  count(*) filter (where l.status in ('overdue','defaulted') and l.due_date < current_date - 30) as overdue_30_plus,
  sum(l.balance) filter (where l.status in ('active','overdue')) as total_outstanding,
  sum(l.balance) filter (where l.status = 'overdue') as total_overdue
from loans l group by l.org_id;

create or replace view public.v_org_financials as
select
  o.id as org_id,
  coalesce(sum(cm.amount) filter (where cm.type = 'injection'), 0) as total_capital_in,
  coalesce(sum(cm.amount) filter (where cm.type = 'disbursement'), 0) as total_disbursed,
  coalesce(sum(cm.amount) filter (where cm.type = 'repayment'), 0) as total_principal_repaid,
  coalesce(sum(cm.amount) filter (where cm.type = 'interest_collected'), 0) as total_interest_collected,
  coalesce(sum(cm.amount) filter (where cm.type = 'profit_withdrawal'), 0) as total_withdrawn,
  coalesce(sum(e.amount) filter (where e.category = 'bad_debt'), 0) as total_bad_debt,
  coalesce(sum(e.amount), 0) as total_expenses
from organizations o
left join capital_movements cm on cm.org_id = o.id
left join expenses e on e.org_id = o.id
group by o.id;

-- ============================================================
-- FUNCTIONS
-- ============================================================

create or replace function public.current_org_id()
returns uuid language sql stable as $$
  select org_id from public.organization_members where user_id = auth.uid() limit 1;
$$;

create or replace function public.current_user_role()
returns text language sql stable as $$
  select role from public.organization_members where user_id = auth.uid() limit 1;
$$;

-- Auto-update loan on repayment
create or replace function public.fn_repayment_trigger()
returns trigger language plpgsql security definer as $$
declare
  v_principal_paid numeric;
begin
  update public.loans
    set total_paid = total_paid + new.amount,
        balance = greatest(0, balance - new.amount),
        updated_at = now()
    where id = new.loan_id;

  select least(new.amount, (select principal - (total_paid - new.amount) from public.loans where id = new.loan_id))
    into v_principal_paid;

  insert into public.capital_movements(org_id, type, amount, reference)
    values (new.org_id, 'repayment', greatest(0, v_principal_paid), 'loan ' || new.loan_id::text);

  if new.amount > v_principal_paid then
    insert into public.capital_movements(org_id, type, amount, reference)
      values (new.org_id, 'interest_collected', new.amount - v_principal_paid, 'loan ' || new.loan_id::text);
  end if;

  update public.customers
    set lifetime_repaid = lifetime_repaid + new.amount, updated_at = now()
    where id = (select customer_id from public.loans where id = new.loan_id);

  update public.loans
    set status = 'paid', updated_at = now()
    where id = new.loan_id and balance <= 0;

  return new;
end;
$$;

create trigger trg_repayment
after insert on public.repayments
for each row execute function public.fn_repayment_trigger();

-- Auto-create profile on signup
create or replace function public.fn_handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger trg_on_auth_user_created
after insert on auth.users
for each row execute function public.fn_handle_new_user();

-- Setup new org on signup
create or replace function public.setup_new_org(p_user_id uuid, p_org_name text)
returns uuid language plpgsql security definer as $$
declare
  v_org_id uuid;
  v_is_first boolean;
begin
  select count(*) = 0 into v_is_first from public.organizations;

  insert into public.organizations(name, subscription_status, trial_ends_at, plan_tier)
  values (p_org_name, 'trialing', now() + interval '14 days', 'starter')
  returning id into v_org_id;

  insert into public.settings(org_id, business_name) values (v_org_id, p_org_name);

  insert into public.organization_members(org_id, user_id, role)
  values (v_org_id, p_user_id, case when v_is_first then 'owner' else 'staff' end);

  return v_org_id;
end;
$$;

-- Generate payment reference (ML-XXXXXX)
create or replace function public.generate_payment_reference()
returns text language plpgsql as $$
declare
  chars text = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  ref text; exists boolean;
begin
  loop
    ref := 'ML-' || string_agg(substr(chars, (random() * length(chars) + 1)::int, 1), '')
           from generate_series(1, 6);
    select true into exists from public.subscription_payments where reference = ref;
    exit when not exists;
  end loop;
  return ref;
end;
$$;

-- Generate loan transfer reference (REP-XXXXXX / DIS-XXXXXX)
create or replace function public.generate_loan_transfer_reference(p_type text)
returns text language plpgsql as $$
declare
  chars text = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  prefix text; ref text; exists boolean;
begin
  prefix := case p_type when 'repayment' then 'REP-' when 'disbursement' then 'DIS-' else 'TRF-' end;
  loop
    ref := prefix || string_agg(substr(chars, (random() * length(chars) + 1)::int, 1), '')
           from generate_series(1, 6);
    select true into exists from public.loan_bank_transfers where reference = ref;
    exit when not exists;
  end loop;
  return ref;
end;
$$;

-- Approve subscription payment
create or replace function public.approve_payment(p_payment_id uuid, p_admin_id uuid)
returns void language plpgsql security definer as $$
declare
  v_org_id uuid; v_days int; v_plan text;
begin
  if not exists (
    select 1 from auth.users au
    join public.platform_admins pa on pa.email = au.email
    where au.id = p_admin_id
  ) then raise exception 'Not a platform admin'; end if;

  select org_id, subscription_days, plan_tier
    into v_org_id, v_days, v_plan
    from public.subscription_payments where id = p_payment_id;

  update public.subscription_payments
    set status = 'verified', verified_at = now(), verified_by = p_admin_id
    where id = p_payment_id;

  update public.organizations
    set subscription_status = 'active', plan_tier = v_plan,
        current_period_end = now() + (v_days || ' days')::interval
    where id = v_org_id;
end;
$$;

create or replace function public.reject_payment(p_payment_id uuid, p_admin_id uuid, p_reason text)
returns void language plpgsql security definer as $$
begin
  if not exists (
    select 1 from auth.users au
    join public.platform_admins pa on pa.email = au.email
    where au.id = p_admin_id
  ) then raise exception 'Not a platform admin'; end if;

  update public.subscription_payments
    set status = 'rejected', verified_at = now(), verified_by = p_admin_id,
        rejection_reason = p_reason
    where id = p_payment_id;
end;
$$;

-- Verify loan bank transfer
create or replace function public.verify_loan_transfer(p_transfer_id uuid, p_user_id uuid)
returns void language plpgsql security definer as $$
declare
  v_org_id uuid; v_loan_id uuid; v_type text; v_amount numeric;
begin
  select org_id, loan_id, type, amount
    into v_org_id, v_loan_id, v_type, v_amount
    from public.loan_bank_transfers where id = p_transfer_id;

  if not exists (
    select 1 from public.organization_members
    where org_id = v_org_id and user_id = p_user_id
  ) then raise exception 'Not an org member'; end if;

  update public.loan_bank_transfers
    set status = 'verified', verified_at = now(), verified_by = p_user_id
    where id = p_transfer_id;

  if v_type = 'repayment' then
    insert into public.repayments (org_id, loan_id, amount, method, reference, recorded_by)
    values (v_org_id, v_loan_id, v_amount, 'bsp_transfer', 'bank transfer verified', p_user_id);
  end if;

  if v_type = 'disbursement' then
    update public.loans
      set status = 'active', disbursement_date = current_date, updated_at = now()
      where id = v_loan_id and status = 'pending';

    insert into public.capital_movements (org_id, type, amount, reference)
    values (v_org_id, 'disbursement', v_amount, 'loan disbursement verified');
  end if;
end;
$$;

create or replace function public.reject_loan_transfer(p_transfer_id uuid, p_user_id uuid, p_reason text)
returns void language plpgsql security definer as $$
declare v_org_id uuid;
begin
  select org_id into v_org_id from public.loan_bank_transfers where id = p_transfer_id;

  if not exists (
    select 1 from public.organization_members
    where org_id = v_org_id and user_id = p_user_id
  ) then raise exception 'Not an org member'; end if;

  update public.loan_bank_transfers
    set status = 'rejected', verified_at = now(), verified_by = p_user_id,
        rejection_reason = p_reason
    where id = p_transfer_id;
end;
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.settings enable row level security;
alter table public.customers enable row level security;
alter table public.loans enable row level security;
alter table public.repayments enable row level security;
alter table public.rollovers enable row level security;
alter table public.brokers enable row level security;
alter table public.expenses enable row level security;
alter table public.capital_movements enable row level security;
alter table public.org_invites enable row level security;
alter table public.platform_settings enable row level security;
alter table public.platform_admins enable row level security;
alter table public.subscription_payments enable row level security;
alter table public.loan_bank_transfers enable row level security;

-- PROFILES
create policy "profiles_self" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- ORGANIZATIONS
create policy "orgs_members" on public.organizations
  for all using (auth.uid() in (select user_id from public.organization_members where org_id = id));

-- ORGANIZATION_MEMBERS
create policy "org_members_read" on public.organization_members
  for select using (
    auth.uid() = user_id
    or auth.uid() in (select user_id from public.organization_members om2 where om2.org_id = organization_members.org_id)
  );
create policy "org_members_write" on public.organization_members
  for all using (
    auth.uid() in (select user_id from public.organization_members where org_id = organization_members.org_id and role in ('owner','admin'))
  );

-- SETTINGS
create policy "settings_members" on public.settings
  for all using (auth.uid() in (select user_id from public.organization_members where org_id = settings.org_id));

-- ORG-SCOPED TABLES (customers, loans, repayments, rollovers, brokers, expenses, capital_movements)
create policy "customers_members" on public.customers for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = customers.org_id));
create policy "loans_members" on public.loans for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = loans.org_id));
create policy "repayments_members" on public.repayments for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = repayments.org_id));
create policy "rollovers_members" on public.rollovers for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = rollovers.org_id));
create policy "brokers_members" on public.brokers for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = brokers.org_id));
create policy "expenses_members" on public.expenses for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = expenses.org_id));
create policy "capital_members" on public.capital_movements for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = capital_movements.org_id));
create policy "invites_members" on public.org_invites for all
  using (auth.uid() in (select user_id from public.organization_members where org_id = org_invites.org_id));

-- PLATFORM SETTINGS (readable by all authenticated)
create policy "platform_settings_read" on public.platform_settings
  for select to authenticated using (true);
create policy "platform_settings_admin_write" on public.platform_settings
  for update using (
    auth.uid() in (select au.id from auth.users au join public.platform_admins pa on pa.email = au.email where au.id = auth.uid())
  );

-- PLATFORM ADMINS
create policy "platform_admins_self" on public.platform_admins
  for select using (
    auth.uid() in (select au.id from auth.users au join public.platform_admins pa on pa.email = au.email where au.id = auth.uid())
  );

-- SUBSCRIPTION PAYMENTS
create policy "subpay_org_read" on public.subscription_payments for select using (
  auth.uid() in (select user_id from public.organization_members where org_id = subscription_payments.org_id)
  or auth.uid() in (select au.id from auth.users au join public.platform_admins pa on pa.email = au.email where au.id = auth.uid())
);
create policy "subpay_org_insert" on public.subscription_payments for insert with check (
  auth.uid() in (select user_id from public.organization_members where org_id = subscription_payments.org_id and role in ('owner','admin'))
);
create policy "subpay_admin_update" on public.subscription_payments for update using (
  auth.uid() in (select au.id from auth.users au join public.platform_admins pa on pa.email = au.email where au.id = auth.uid())
);

-- LOAN BANK TRANSFERS
create policy "loan_transfers_org_read" on public.loan_bank_transfers for select
  using (auth.uid() in (select user_id from public.organization_members where org_id = loan_bank_transfers.org_id));
create policy "loan_transfers_org_insert" on public.loan_bank_transfers for insert
  with check (auth.uid() in (select user_id from public.organization_members where org_id = loan_bank_transfers.org_id));
create policy "loan_transfers_org_update" on public.loan_bank_transfers for update
  using (auth.uid() in (select user_id from public.organization_members where org_id = loan_bank_transfers.org_id));

-- VIEWS
grant select on public.v_portfolio_health to authenticated;
grant select on public.v_org_financials to authenticated;

-- STORAGE BUCKETS
insert into storage.buckets (id, name, public) values ('receipts','receipts', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('loan-receipts','loan-receipts', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('uploads','uploads', true) on conflict (id) do nothing;

create policy "receipts_org_read" on storage.objects for select using (
  bucket_id = 'receipts' and (
    auth.uid() in (select user_id from public.organization_members where org_id = ((storage.foldername(name))[1])::uuid)
    or auth.uid() in (select au.id from auth.users au join public.platform_admins pa on pa.email = au.email where au.id = auth.uid())
  )
);
create policy "receipts_org_insert" on storage.objects for insert with check (
  bucket_id = 'receipts' and auth.uid() in (select user_id from public.organization_members where org_id = ((storage.foldername(name))[1])::uuid)
);

create policy "loan_receipts_org_read" on storage.objects for select using (
  bucket_id = 'loan-receipts' and auth.uid() in (select user_id from public.organization_members where org_id = ((storage.foldername(name))[1])::uuid)
);
create policy "loan_receipts_org_insert" on storage.objects for insert with check (
  bucket_id = 'loan-receipts' and auth.uid() in (select user_id from public.organization_members where org_id = ((storage.foldername(name))[1])::uuid)
);

-- GRANTS
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;
grant execute on function public.setup_new_org to authenticated;
grant execute on function public.current_org_id to authenticated;
grant execute on function public.current_user_role to authenticated;
grant execute on function public.generate_payment_reference to authenticated;
grant execute on function public.generate_loan_transfer_reference to authenticated;
grant execute on function public.approve_payment to authenticated;
grant execute on function public.reject_payment to authenticated;
grant execute on function public.verify_loan_transfer to authenticated;
grant execute on function public.reject_loan_transfer to authenticated;