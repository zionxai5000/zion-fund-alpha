-- ZionX ledger for one person (Alex).
-- Apply in the Supabase SQL editor or via the CLI.
-- The runner connects with the service role. The phone uses an authenticated
-- session and cannot insert proposals, consume them, or read the service key.
-- Broker keys are not stored in this database.

create table if not exists device_keys (
  public_key text primary key,
  label text not null,
  registered_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table if not exists proposals (
  id text primary key,
  strategy text not null,
  status text not null check (status in ('pending', 'approved', 'consumed', 'expired', 'rejected', 'cancelled')),
  nonce text not null unique,
  nonce_used boolean not null default false,
  payload jsonb not null,
  payload_hash text not null,
  rationale text not null,
  created_at timestamptz not null,
  expires_at timestamptz not null,
  approved_at timestamptz,
  consumed_at timestamptz,
  device_public_key text,
  signature text,
  version integer not null default 1
);

create table if not exists approval_submissions (
  id bigint generated always as identity primary key,
  proposal_id text not null references proposals (id),
  public_key text not null,
  signature text not null,
  nonce text not null,
  submitted_at timestamptz not null default now()
);

create table if not exists positions (
  symbol text primary key,
  qty numeric not null,
  avg_cost numeric not null,
  updated_at timestamptz not null
);

create table if not exists fills (
  id bigint generated always as identity primary key,
  proposal_id text references proposals (id),
  client_order_id text not null unique,
  broker_order_id text,
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  qty numeric not null,
  limit_price numeric not null,
  fill_price numeric,
  status text not null,
  created_at timestamptz not null default now()
);

create table if not exists equity_curve (
  as_of date not null,
  book text not null,
  equity numeric not null,
  primary key (as_of, book)
);

create table if not exists audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  detail jsonb not null default '{}'::jsonb
);

create table if not exists risk_state (
  id integer primary key default 1 check (id = 1),
  peak_equity numeric,
  suspended boolean not null default false,
  kill_switch boolean not null default false,
  consecutive_rejects integer not null default 0,
  orders_today integer not null default 0,
  orders_today_on date,
  halt_reason text
);

insert into risk_state (id, peak_equity)
values (1, 0)
on conflict (id) do nothing;

create table if not exists push_tokens (
  token text primary key,
  registered_at timestamptz not null default now()
);

create or replace function proposals_guard_transition()
returns trigger
language plpgsql
as $$
begin
  if old.status = new.status then
    return new;
  end if;
  if old.status = 'pending' and new.status in ('approved', 'rejected', 'expired', 'cancelled') then
    return new;
  end if;
  if old.status = 'approved' and new.status in ('consumed', 'expired', 'cancelled') then
    return new;
  end if;
  raise exception 'illegal proposal transition % -> %', old.status, new.status;
end;
$$;

drop trigger if exists proposals_guard_transition on proposals;
create trigger proposals_guard_transition
before update on proposals
for each row
execute function proposals_guard_transition();

alter table device_keys enable row level security;
alter table proposals enable row level security;
alter table approval_submissions enable row level security;
alter table positions enable row level security;
alter table fills enable row level security;
alter table equity_curve enable row level security;
alter table audit_log enable row level security;
alter table risk_state enable row level security;
alter table push_tokens enable row level security;

-- Authenticated Alex can read the book and file a signature.
-- The service role (runner) bypasses these policies.
create policy device_keys_read on device_keys
  for select to authenticated using (revoked_at is null);

create policy proposals_read on proposals
  for select to authenticated using (true);

create policy submissions_insert on approval_submissions
  for insert to authenticated with check (true);

create policy submissions_read on approval_submissions
  for select to authenticated using (true);

create policy positions_read on positions
  for select to authenticated using (true);

create policy fills_read on fills
  for select to authenticated using (true);

create policy equity_read on equity_curve
  for select to authenticated using (true);

create policy audit_read on audit_log
  for select to authenticated using (true);

create policy risk_read on risk_state
  for select to authenticated using (true);

create policy risk_kill on risk_state
  for update to authenticated using (true)
  with check (kill_switch is not null);

create policy push_upsert on push_tokens
  for insert to authenticated with check (true);

-- There is deliberately no policy that lets the phone set proposals.status.
-- pending -> approved happens in the runner after the signature verifies.
-- approved -> consumed happens in the runner immediately before a paper order.
