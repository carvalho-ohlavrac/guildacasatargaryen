-- CASA TARGARYEN — BANCO SUPABASE
-- Execute este arquivo no SQL Editor do seu projeto Supabase.
-- Depois crie o usuário administrador no Authentication > Users.
-- Use como e-mail de login: ohlavrac@casatargaryen.local
-- Senha: a senha escolhida pelo R5. O site não grava a senha no código.

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  class text default 'Membro',
  created_at timestamptz not null default now()
);

create table if not exists public.rotation_state (
  id integer primary key default 1 check (id = 1),
  cycle integer not null default 1,
  claimed jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.kundun (
  id integer primary key default 1 check (id = 1),
  event_date date,
  event_time time,
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  role text not null default 'member' check (role in ('member','admin'))
);

-- Função usada pelas políticas para saber se o usuário autenticado é R5/admin.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.members enable row level security;
alter table public.rotation_state enable row level security;
alter table public.notices enable row level security;
alter table public.kundun enable row level security;
alter table public.gallery enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "public read members" on public.members;
drop policy if exists "admin write members" on public.members;
create policy "public read members" on public.members for select using (true);
create policy "admin write members" on public.members for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read rotation" on public.rotation_state;
drop policy if exists "admin write rotation" on public.rotation_state;
create policy "public read rotation" on public.rotation_state for select using (true);
create policy "admin write rotation" on public.rotation_state for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read notices" on public.notices;
drop policy if exists "admin write notices" on public.notices;
create policy "public read notices" on public.notices for select using (true);
create policy "admin write notices" on public.notices for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read kundun" on public.kundun;
drop policy if exists "admin write kundun" on public.kundun;
create policy "public read kundun" on public.kundun for select using (true);
create policy "admin write kundun" on public.kundun for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read gallery" on public.gallery;
drop policy if exists "admin write gallery" on public.gallery;
create policy "public read gallery" on public.gallery for select using (true);
create policy "admin write gallery" on public.gallery for all using (public.is_admin()) with check (public.is_admin());

-- Perfil: cada usuário autenticado só pode ver o próprio perfil.
drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select using (id = auth.uid());

insert into public.rotation_state(id, cycle, claimed)
values (1, 1, '[]'::jsonb)
on conflict (id) do nothing;

insert into public.kundun(id) values (1) on conflict (id) do nothing;

insert into public.members(name, class)
select * from (values
  ('Ohlavrack','Membro'),
  ('NathelSyorori','Membro'),
  ('Antônio','Membro'),
  ('Blissboyer','Membro'),
  ('Boleta','Membro')
) as v(name,class)
where not exists (select 1 from public.members);

-- Após criar o usuário em Authentication > Users, substitua o UUID abaixo pelo ID dele:
-- insert into public.profiles(id, username, role)
-- values ('UUID_DO_USUARIO_ADMIN', 'ohlavrac', 'admin');

-- Realtime: no painel Database > Replication, ative estas tabelas:
-- members, rotation_state, notices, kundun, gallery

-- GALERIA: crie um bucket público chamado "gallery" no Storage.
-- Se preferir, pode executar:
insert into storage.buckets (id, name, public)
values ('gallery','gallery',true)
on conflict (id) do update set public = true;

drop policy if exists "public view gallery files" on storage.objects;
drop policy if exists "admin upload gallery files" on storage.objects;
drop policy if exists "admin delete gallery files" on storage.objects;
create policy "public view gallery files" on storage.objects for select using (bucket_id = 'gallery');
create policy "admin upload gallery files" on storage.objects for insert with check (bucket_id = 'gallery' and public.is_admin());
create policy "admin delete gallery files" on storage.objects for delete using (bucket_id = 'gallery' and public.is_admin());


-- Ative sincronização em tempo real para todos os membros.
do $$
begin
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.rotation_state; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.notices; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.kundun; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.gallery; exception when duplicate_object then null; end;
end $$;
