-- Phase 3 follow-up: admin-only profile lookup by email for curator promotion.
-- Manual execution in the Supabase SQL Editor after 0010. Re-runnable.

create or replace function find_profile_by_email(p_email text)
returns table (
  id uuid,
  email text,
  display_name text,
  role app_role,
  avatar_url text
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not is_admin() then
    raise exception 'admin only';
  end if;

  if btrim(coalesce(p_email, '')) = '' then
    return;
  end if;

  return query
    select p.id,
           u.email,
           p.display_name,
           p.role,
           p.avatar_url
    from auth.users u
    join profiles p on p.id = u.id
    where lower(u.email) = lower(btrim(p_email))
    limit 1;
end;
$$;

revoke all on function find_profile_by_email(text) from public;
grant execute on function find_profile_by_email(text) to authenticated;
