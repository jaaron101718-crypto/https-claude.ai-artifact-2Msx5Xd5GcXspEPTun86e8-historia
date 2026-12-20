-- =====================================================================
--  GoalProject · Área de usuarios (cuentas por rol)
--  Pega TODO este archivo en Supabase → SQL Editor → New query → Run.
--  Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- 1) Tablas --------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.clientes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid unique references auth.users(id) on delete set null,
  usuario   text not null unique check (usuario ~ '^[a-z0-9][a-z0-9.]{2,23}$'),
  rol       text not null default 'usuario',
  nombre    text not null,
  email     text not null,
  club      text,
  servicio  text,
  mensaje   text,
  activo    boolean not null default true,
  creado    timestamptz not null default now()
);
alter table public.clientes add column if not exists rol text not null default 'usuario';
alter table public.clientes drop constraint if exists clientes_rol_check;
alter table public.clientes add constraint clientes_rol_check
  check (rol in ('direccion','entrenador','profesor','alumno','jugador','usuario'));

-- Cada material va a UNA cuenta (cliente_id) o a TODO un rol (rol)
create table if not exists public.items (
  id          bigint generated always as identity primary key,
  cliente_id  uuid references public.clientes(id) on delete cascade,
  rol         text,
  tipo        text not null check (tipo in ('video','pdf','enlace','nota')),
  titulo      text not null,
  descripcion text,
  ruta        text,   -- archivo dentro del almacén «clientes»
  url         text,   -- o un enlace externo (YouTube, Vimeo, Drive…)
  creado      timestamptz not null default now()
);
alter table public.items alter column cliente_id drop not null;
alter table public.items add column if not exists rol text;
alter table public.items drop constraint if exists items_destino_check;
alter table public.items add constraint items_destino_check
  check (cliente_id is not null or rol in ('direccion','entrenador','profesor','alumno','jugador','usuario'));
create index if not exists items_cliente_idx on public.items(cliente_id, creado desc);
create index if not exists items_rol_idx on public.items(rol, creado desc);

-- 2) Funciones de apoyo ---------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Ficha activa de quien hace la petición
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as $$
  select rol from public.clientes where user_id = auth.uid() and activo limit 1;
$$;

-- Entrar con «usuario» en vez de email
create or replace function public.email_de_usuario(u text) returns text
language sql stable security definer set search_path = public as $$
  select email from public.clientes where usuario = lower(trim(u)) and activo limit 1;
$$;
revoke all on function public.email_de_usuario(text) from public;
grant execute on function public.email_de_usuario(text) to anon, authenticated;

-- 3) Seguridad por filas (cada cuenta solo ve lo suyo y lo de su rol) ----
alter table public.admins   enable row level security;
alter table public.clientes enable row level security;
alter table public.items    enable row level security;

drop policy if exists "admins: ver la propia fila" on public.admins;
create policy "admins: ver la propia fila" on public.admins
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "clientes: admin todo" on public.clientes;
create policy "clientes: admin todo" on public.clientes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "clientes: ver la propia ficha" on public.clientes;
create policy "clientes: ver la propia ficha" on public.clientes
  for select to authenticated using (user_id = auth.uid() and activo);

drop policy if exists "items: admin todo" on public.items;
create policy "items: admin todo" on public.items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "items: ver los propios" on public.items;
create policy "items: ver los propios" on public.items
  for select to authenticated using (
    exists (select 1 from public.clientes c
            where c.id = items.cliente_id and c.user_id = auth.uid() and c.activo)
    or (items.rol is not null and items.rol = public.mi_rol()));

-- 4) Almacén privado de archivos ----------------------------------------
--  Carpetas: «<id de la cuenta>/…» para una persona, «rol-<rol>/…» para todo un rol
insert into storage.buckets (id, name, public)
values ('clientes', 'clientes', false)
on conflict (id) do nothing;

drop policy if exists "archivos: admin todo" on storage.objects;
create policy "archivos: admin todo" on storage.objects
  for all to authenticated
  using (bucket_id = 'clientes' and public.is_admin())
  with check (bucket_id = 'clientes' and public.is_admin());

drop policy if exists "archivos: el cliente ve los suyos" on storage.objects;
create policy "archivos: el cliente ve los suyos" on storage.objects
  for select to authenticated using (
    bucket_id = 'clientes'
    and (
      (storage.foldername(name))[1] in (
        select c.id::text from public.clientes c where c.user_id = auth.uid() and c.activo)
      or (storage.foldername(name))[1] = 'rol-' || public.mi_rol()));

-- 5) Administradores (GoalProject) ---------------------------------------
-- Crea vuestras cuentas en Authentication → Users → Add user (email +
-- contraseña, marcando «Auto Confirm User»). Cambia el email de abajo por
-- los vuestros y ejecuta solo estas líneas:
--
-- insert into public.admins (user_id)
-- select id from auth.users
-- where email in ('goalproject.info@gmail.com')
-- on conflict do nothing;
-- =====================================================================
--  GoalProject · Funciones de administración de cuentas
--  Pega este archivo en Supabase → SQL Editor → New query → Run.
--  Solo los administradores pueden usarlas.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

-- Poner una contraseña nueva a una cuenta (cuando la persona la olvida)
create or replace function public.cambiar_contrasena(cuenta uuid, nueva text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then raise exception 'Solo administración'; end if;
  if length(coalesce(nueva, '')) < 8 then raise exception 'La contraseña debe tener al menos 8 caracteres'; end if;
  update auth.users
     set encrypted_password = extensions.crypt(nueva, extensions.gen_salt('bf')), updated_at = now()
   where id = (select user_id from public.clientes where id = cuenta);
  if not found then raise exception 'Esa cuenta no existe'; end if;
end $$;
revoke all on function public.cambiar_contrasena(uuid, text) from public, anon;
grant execute on function public.cambiar_contrasena(uuid, text) to authenticated;

-- Borrar del todo una cuenta: su ficha, su material y su acceso
create or replace function public.borrar_cuenta(cuenta uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'Solo administración'; end if;
  select user_id into uid from public.clientes where id = cuenta;
  delete from public.clientes where id = cuenta;
  if uid is not null and not exists (select 1 from public.admins where user_id = uid) then
    delete from auth.users where id = uid;
  end if;
end $$;
revoke all on function public.borrar_cuenta(uuid) from public, anon;
grant execute on function public.borrar_cuenta(uuid) to authenticated;
