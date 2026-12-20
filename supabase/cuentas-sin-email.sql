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
