create type public.app_role as enum ('master', 'user');
create type public.access_status as enum ('pending', 'approved', 'blocked');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  company text not null default '',
  status public.access_status not null default 'pending',
  expires_at date,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
create index user_roles_user_id_idx on public.user_roles(user_id);
create index profiles_status_idx on public.profiles(status);

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "Own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Master reads all" on public.profiles for select to authenticated using (public.has_role(auth.uid(), 'master'));
create policy "Master updates all" on public.profiles for update to authenticated using (public.has_role(auth.uid(), 'master')) with check (public.has_role(auth.uid(), 'master'));
create policy "Own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(), 'master'));

-- First account becomes master (approved, no expiry); others wait for approval.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
declare is_first boolean;
begin
  select not exists (select 1 from public.user_roles where role = 'master') into is_first;
  insert into public.profiles (id, full_name, email, company, status)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.email, ''),
          coalesce(new.raw_user_meta_data->>'company', ''),
          case when is_first then 'approved'::public.access_status else 'pending'::public.access_status end);
  insert into public.user_roles (user_id, role) values (new.id, case when is_first then 'master'::public.app_role else 'user'::public.app_role end);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();