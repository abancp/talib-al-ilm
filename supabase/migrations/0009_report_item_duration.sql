-- Older imports can have duration_sec = 0. Let an authenticated learner report
-- the real duration observed from the YouTube player so progress can be
-- calculated. The function is deliberately narrow: published courses only,
-- sane duration range, and no change when the stored value is already close.
create or replace function report_item_duration(p_item uuid, p_duration int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  d int := greatest(coalesce(p_duration, 0), 0);
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if d < 1 or d > 86400 then
    return;
  end if;

  if not exists (
    select 1
    from course_items ci
    join courses c on c.id = ci.course_id
    where ci.id = p_item and c.status = 'published'
  ) then
    return;
  end if;

  update course_items
  set duration_sec = d
  where id = p_item
    and (duration_sec = 0 or abs(duration_sec - d) > 5);
end;
$$;

revoke all on function report_item_duration(uuid, int) from public;
grant execute on function report_item_duration(uuid, int) to authenticated;
