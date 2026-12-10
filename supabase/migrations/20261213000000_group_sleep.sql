-- Nhóm cùng theo dõi giấc ngủ: chủ nhóm bật "track_sleep", khi đó thành viên thấy giấc ngủ của nhau
-- (giờ ngủ, giờ dậy, thời lượng, cảm nhận). Ghi chú riêng của mỗi đêm KHÔNG chia sẻ.
-- Mặc định tắt, để các nhóm có sẵn không tự dưng lộ giấc ngủ.

alter table public.groups add column if not exists track_sleep boolean not null default false;

create or replace function public.set_group_sleep(p_group uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.member_role(p_group) is distinct from 'owner' then raise exception 'Chỉ chủ nhóm được đổi'; end if;
  update groups set track_sleep = p_on where id = p_group;
end $$;

-- Giấc ngủ của các thành viên trong nhóm, tối đa 60 ngày gần nhất.
-- Chỉ trả dữ liệu khi người gọi là thành viên và nhóm đang bật theo dõi giấc ngủ.
create or replace function public.group_sleep(p_group uuid, p_since date)
returns table (user_id uuid, day date, bed_at timestamptz, wake_at timestamptz, minutes int, quality smallint)
language sql stable security definer set search_path = public as $$
  select s.user_id, s.day, s.bed_at, s.wake_at, s.minutes, s.quality
  from sleep_logs s
  join group_members m on m.user_id = s.user_id and m.group_id = p_group
  join groups g on g.id = p_group and g.track_sleep
  where public.is_member(p_group)
    and s.day >= greatest(p_since, public.vn_today() - 60)
  order by s.day desc
$$;

revoke all on function public.set_group_sleep(uuid, boolean) from public, anon;
grant execute on function public.set_group_sleep(uuid, boolean) to authenticated;
revoke all on function public.group_sleep(uuid, date) from public, anon;
grant execute on function public.group_sleep(uuid, date) to authenticated;
