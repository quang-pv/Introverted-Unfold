-- Giấc ngủ là một thói quen trong nhóm (không còn tab riêng):
-- ghi giấc ngủ đêm qua (tay hoặc tự đồng bộ từ iPhone) = điểm danh cho mọi nhóm "thói quen giấc ngủ" (track_sleep) mình đang ở.
-- Chỉ áp cho đêm qua và đêm trước đó (để bù), không đụng tới các đêm cũ hơn khi đồng bộ hàng loạt.
-- Xoá giấc ngủ của đêm đó thì bỏ luôn lượt điểm danh tự động.

create or replace function public.sleep_to_checkins() returns trigger
language plpgsql security definer set search_path = public as $$
declare r sleep_logs; note_text text;
begin
  if tg_op = 'DELETE' then
    if old.day >= public.vn_today() - 1 then
      delete from checkins c using groups g
      where c.group_id = g.id and g.track_sleep and c.user_id = old.user_id and c.day = old.day;
    end if;
    return old;
  end if;

  r := new;
  if r.day < public.vn_today() - 1 or r.day > public.vn_today() then return new; end if;
  note_text := '🌙 ' || to_char(r.bed_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
            || ' → ☀️ ' || to_char(r.wake_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
            || ' · ' || (r.minutes / 60) || 'g' || case when r.minutes % 60 > 0 then ' ' || lpad((r.minutes % 60)::text, 2, '0') || 'p' else '' end;

  insert into checkins (group_id, user_id, day, note)
  select m.group_id, r.user_id, r.day, note_text
  from group_members m join groups g on g.id = m.group_id and g.track_sleep
  where m.user_id = r.user_id
    and r.day >= (m.joined_at at time zone 'Asia/Ho_Chi_Minh')::date
  on conflict (group_id, user_id, day) do update set note = excluded.note;
  return new;
end $$;

drop trigger if exists sleep_to_checkins on public.sleep_logs;
create trigger sleep_to_checkins after insert or update or delete on public.sleep_logs
  for each row execute function public.sleep_to_checkins();

revoke all on function public.sleep_to_checkins() from public, anon, authenticated;

-- Nhóm thói quen giấc ngủ không điểm danh tay (phải ghi giờ ngủ), để điểm của cả nhóm luôn có dữ liệu
create or replace function public.block_manual_sleep_checkin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Lượt do trigger giấc ngủ ghi thì cho qua (pg_trigger_depth > 1)
  if pg_trigger_depth() <= 1 and exists (select 1 from groups g where g.id = new.group_id and g.track_sleep) then
    raise exception 'Nhóm giấc ngủ: hãy ghi giờ ngủ và giờ dậy để điểm danh';
  end if;
  return new;
end $$;

drop trigger if exists block_manual_sleep_checkin on public.checkins;
create trigger block_manual_sleep_checkin before insert on public.checkins
  for each row execute function public.block_manual_sleep_checkin();

revoke all on function public.block_manual_sleep_checkin() from public, anon, authenticated;

-- ---------- Bỏ chế độ tự lấy giấc ngủ từ điện thoại (app Phím tắt) ----------
-- Giấc ngủ chỉ còn ghi tay trong nhóm. Gỡ hàm nhận dữ liệu từ điện thoại (đang mở cho khách chưa đăng nhập)
-- và bảng mã đồng bộ. Các đêm đã đồng bộ trước đây vẫn giữ nguyên trong sleep_logs.
drop function if exists public.sleep_sync(text, text);
drop function if exists public.sleep_new_token();
drop function if exists public.sleep_token_status();
drop function if exists public.sleep_revoke_token();
drop table if exists public.sleep_tokens;
drop function if exists public.sleep_hash(text);
