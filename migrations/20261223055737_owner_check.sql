-- owner check
--
-- Lets the admin pages ask "is the signed-in user an owner?" through the data API
-- (backend.rpc('is_owner')), without exposing private.admins. Requirement 5.2.
-- Returns false for anyone not signed in or not listed in private.admins.

create function public.is_owner() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select private.is_admin() $$;

revoke execute on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;
