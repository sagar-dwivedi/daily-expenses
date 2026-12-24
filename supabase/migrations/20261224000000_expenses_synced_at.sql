-- When the server last stored each row. Devices page their restore by this instead of updated_at,
-- which is the phone's clock at the time of the edit: a row edited earlier but uploaded later would
-- land behind another device's position and never be fetched.
-- Apply before releasing the app version that reads it. Older app versions keep working.
-- Written to be re-runnable.

alter table public.expenses
  add column if not exists synced_at timestamptz not null default now();

-- Always the server's time, whatever the client sends.
create or replace function public.set_expense_synced_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.synced_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists expenses_set_synced_at on public.expenses;
create trigger expenses_set_synced_at
  before insert or update on public.expenses
  for each row execute function public.set_expense_synced_at();

-- Restore pages by keyset on (synced_at, id) within one user. The (user_id, updated_at, id) index
-- stays while older app versions still page by it.
create index if not exists expenses_user_synced_idx
  on public.expenses (user_id, synced_at, id);
