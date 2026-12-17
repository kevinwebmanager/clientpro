-- CLIENTPRO — schéma initial Supabase
-- À exécuter dans Supabase SQL Editor avec un projet neuf.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  business_name text,
  role text not null default 'merchant' check (role in ('merchant','admin')),
  plan text not null default 'free' check (plan in ('free','pro','business')),
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  amount numeric(14,0) not null check (amount > 0),
  paid_amount numeric(14,0) not null default 0 check (paid_amount >= 0 and paid_amount <= amount),
  due_date date,
  note text,
  status text not null default 'pending' check (status in ('pending','paid')),
  created_at timestamptz not null default now()
);

create table if not exists public.repayments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  debt_id uuid not null references public.debts(id) on delete cascade,
  amount numeric(14,0) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create or replace function public.create_profile_for_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, business_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'business_name', 'Mon entreprise'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_clientpro on auth.users;
create trigger on_auth_user_created_clientpro
after insert on auth.users
for each row execute procedure public.create_profile_for_user();

create or replace function public.record_repayment(p_debt_id uuid, p_amount numeric)
returns void language plpgsql security invoker set search_path = public
as $$
declare
  v_debt public.debts%rowtype;
begin
  if p_amount <= 0 then raise exception 'Le montant doit être positif'; end if;
  select * into v_debt from public.debts
  where id = p_debt_id and owner_id = auth.uid()
  for update;
  if not found then raise exception 'Dette introuvable'; end if;
  if p_amount > (v_debt.amount - v_debt.paid_amount) then
    raise exception 'Le paiement dépasse le solde restant';
  end if;
  insert into public.repayments(owner_id, debt_id, amount)
  values (auth.uid(), p_debt_id, p_amount);
  update public.debts
  set paid_amount = paid_amount + p_amount,
      status = case when paid_amount + p_amount >= amount then 'paid' else 'pending' end
  where id = p_debt_id and owner_id = auth.uid();
end;
$$;

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.debts enable row level security;
alter table public.repayments enable row level security;

create policy "profile read own" on public.profiles for select using (id = auth.uid());
-- Aucun droit UPDATE direct sur profiles : les rôles et forfaits doivent être modifiés
-- uniquement côté serveur par un administrateur autorisé.

create policy "clients own select" on public.clients for select using (owner_id = auth.uid());
create policy "clients own insert" on public.clients for insert with check (owner_id = auth.uid());
create policy "clients own update" on public.clients for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "clients own delete" on public.clients for delete using (owner_id = auth.uid());

create policy "debts own select" on public.debts for select using (owner_id = auth.uid());
create policy "debts own insert" on public.debts for insert with check (
  owner_id = auth.uid() and exists (
    select 1 from public.clients c where c.id = client_id and c.owner_id = auth.uid()
  )
);
create policy "debts own update" on public.debts for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "debts own delete" on public.debts for delete using (owner_id = auth.uid());

create policy "repayments own select" on public.repayments for select using (owner_id = auth.uid());
create policy "repayments own insert" on public.repayments for insert with check (
  owner_id = auth.uid() and exists (
    select 1 from public.debts d where d.id = debt_id and d.owner_id = auth.uid()
  )
);

grant execute on function public.record_repayment(uuid,numeric) to authenticated;
