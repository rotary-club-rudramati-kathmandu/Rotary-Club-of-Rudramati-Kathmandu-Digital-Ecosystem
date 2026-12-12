
begin;

create or replace function private.is_active_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.current_membership_role() = 'super_admin',
    false
  );
$$;

commit;
