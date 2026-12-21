-- join_box tells a wrong code from an expired one, so the app can say "ask for a new code" only when that helps.
-- Same signature, so the grants from the first migration stay. The app matches on the message text.
-- PTxxx codes set the HTTP status (404 wrong code, 410 expired); the first migration's P0002 surfaced as a 500.
create or replace function public.join_box(invite_code text, display_name text default '') returns uuid
  language plpgsql security definer set search_path = ''
  as $$
  declare
    uid text := (select auth.uid());
    target uuid;
    expires timestamptz;
  begin
    if uid is null then raise exception 'sign in first' using errcode = '42501'; end if;
    select i.box_id, i.expires_at into target, expires from public.invites i
      where i.code = upper(trim(invite_code));
    if target is null then raise exception 'that invite code is not valid' using errcode = 'PT404'; end if;
    if expires <= now() then
      -- already in the box: an old link still just opens it
      if exists (select 1 from public.box_members m where m.box_id = target and m.user_id = uid) then return target; end if;
      raise exception 'that invite code has expired' using errcode = 'PT410';
    end if;
    insert into public.box_members (box_id, user_id, role, display_name)
      values (target, uid, 'relative', left(coalesce(display_name, ''), 60))
      on conflict (box_id, user_id) do nothing;
    return target;
  end $$;
