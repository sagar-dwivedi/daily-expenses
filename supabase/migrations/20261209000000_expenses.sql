-- Cloud copy of the on-device expenses table. The phone is the source of truth;
-- this table is a per-user backup that sync.ts pushes to and restores from.
-- Written to be re-runnable, so it is safe to apply over a table created by hand.

create table if not exists public.expenses (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount_paise bigint not null check (amount_paise > 0),
  description  text not null default '',
  created_at   timestamptz not null,
  updated_at   timestamptz not null,
  deleted_at   timestamptz  -- soft delete: lets a deletion propagate to other devices
);

-- Restore pages by keyset on (updated_at, id) within one user.
create index if not exists expenses_user_updated_idx
  on public.expenses (user_id, updated_at, id);

alter table public.expenses enable row level security;

-- Existing projects hand every Data API role full privileges on new tables by default. Start from
-- nothing and grant only what the client uses: it upserts and selects, and never deletes.
revoke all on table public.expenses from anon, authenticated;
grant select, insert, update on table public.expenses to authenticated;
grant select, insert, update, delete on table public.expenses to service_role;

-- (select auth.uid()) is evaluated once per query instead of once per row.
drop policy if exists "expenses_select_own" on public.expenses;
create policy "expenses_select_own" on public.expenses
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "expenses_insert_own" on public.expenses;
create policy "expenses_insert_own" on public.expenses
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- WITH CHECK stops a user reassigning a row to someone else.
drop policy if exists "expenses_update_own" on public.expenses;
create policy "expenses_update_own" on public.expenses
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
