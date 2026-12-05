-- 011_payment_tests
-- Admin-only log of live $1.00 Authorize.net test charges (invoice prefix FG-TEST-).
-- Card data is never stored. Writes happen with the service role after a server-side
-- admin check. Authenticated admins may read the log. Nobody else can.

create table public.payment_tests (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete restrict,
  amount_cents int not null default 100 check (amount_cents = 100),
  invoice_number text not null unique check (invoice_number ~ '^FG-TEST-[A-F0-9]{12}$'),
  -- Must match TEST_CHARGE_DESCRIPTION in src/lib/authnet.ts
  description text not null check (description = 'FairGround admin test charge'),
  status text not null check (status in ('approved', 'declined', 'error', 'held', 'voided')),
  authnet_transaction_id text check (authnet_transaction_id is null or authnet_transaction_id ~ '^[0-9]{1,20}$'),
  response_code text check (response_code is null or char_length(response_code) <= 32),
  response_message text not null check (char_length(response_message) between 1 and 500),
  transaction_status text check (transaction_status is null or char_length(transaction_status) <= 40),
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_tests_approved_has_trans check (status <> 'approved' or authnet_transaction_id is not null),
  constraint payment_tests_voided_has_trans check (status <> 'voided' or authnet_transaction_id is not null),
  constraint payment_tests_voided_at_check check (
    (status = 'voided' and voided_at is not null)
    or (status <> 'voided' and voided_at is null)
  )
);

create unique index payment_tests_trans_id_key
  on public.payment_tests (authnet_transaction_id)
  where authnet_transaction_id is not null;

create index payment_tests_created_idx on public.payment_tests (created_at desc);
create index payment_tests_admin_idx on public.payment_tests (admin_id);

create trigger payment_tests_updated_at before update on public.payment_tests
  for each row execute function private.set_updated_at();

alter table public.payment_tests enable row level security;

revoke all on public.payment_tests from anon, authenticated;
grant select, insert, update, delete on public.payment_tests to service_role;
grant select on public.payment_tests to authenticated;

create policy "payment tests admin read" on public.payment_tests
  for select to authenticated
  using ((select private.is_admin()));
