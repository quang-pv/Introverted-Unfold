-- Tính năng Thói quen: nhóm điểm danh hằng ngày, xếp hạng, quỹ cam kết.
-- Nguyên tắc:
--   * Ngày tính theo giờ Việt Nam và do máy chủ quyết định.
--   * Không ai ghi thẳng vào bảng checkins/groups/group_members; mọi thay đổi đi qua hàm RPC
--     để luật (điểm danh bù đến 10h sáng, chỉ chủ nhóm sửa luật quỹ...) không bị lách.
--   * Số tiền quỹ luôn được TÍNH từ lượt điểm danh, không lưu riêng, nên không bao giờ lệch.

-- ---------- Tiện ích ----------
create or replace function public.vn_now() returns timestamp
language sql stable as $$ select now() at time zone 'Asia/Ho_Chi_Minh' $$;

create or replace function public.vn_today() returns date
language sql stable as $$ select public.vn_now()::date $$;

-- ---------- Bảng ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar text not null default '🙂' check (char_length(avatar) <= 16),
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  habit_name text not null check (char_length(habit_name) between 1 and 80),
  habit_emoji text not null default '✅' check (char_length(habit_emoji) <= 16),
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  -- per_checkin: mỗi lần điểm danh góp fund_amount; per_miss: mỗi ngày bỏ lỡ góp fund_amount; off: tắt quỹ
  fund_mode text not null default 'per_checkin' check (fund_mode in ('per_checkin', 'per_miss', 'off')),
  fund_amount integer not null default 1000 check (fund_amount between 0 and 1000000),
  fund_monthly_cap integer check (fund_monthly_cap is null or fund_monthly_cap >= 0),
  fund_goal text check (char_length(fund_goal) <= 200),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('owner', 'treasurer', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index on public.group_members (user_id);

create table public.checkins (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  unique (group_id, user_id, day)
);
create index on public.checkins (group_id, day);

-- ---------- Hồ sơ tự tạo khi đăng ký ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, 'ban'), '@', 1)
    ), 40)
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Hàm kiểm tra quyền (security definer để tránh RLS gọi đệ quy) ----------
create or replace function public.is_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid())
$$;

create or replace function public.member_role(gid uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from group_members where group_id = gid and user_id = auth.uid()
$$;

create or replace function public.shares_group(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from group_members a join group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = other
  )
$$;

-- ---------- RLS: chỉ đọc trong nhóm của mình; ghi qua RPC ----------
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.checkins enable row level security;

create policy "xem hồ sơ của mình và bạn cùng nhóm" on public.profiles
  for select to authenticated using (id = auth.uid() or public.shares_group(id));
create policy "sửa hồ sơ của mình" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "thành viên xem nhóm" on public.groups
  for select to authenticated using (public.is_member(id));

create policy "thành viên xem danh sách nhóm" on public.group_members
  for select to authenticated using (public.is_member(group_id));

create policy "thành viên xem điểm danh" on public.checkins
  for select to authenticated using (public.is_member(group_id));

-- Realtime cho danh sách "hôm nay ai đã điểm danh" (vẫn tuân theo RLS)
alter publication supabase_realtime add table public.checkins;

-- ---------- RPC ----------
create or replace function public.create_group(p_name text, p_habit text, p_emoji text default '✅')
returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  insert into groups (name, habit_name, habit_emoji, created_by)
  values (trim(p_name), trim(p_habit), coalesce(nullif(trim(p_emoji), ''), '✅'), auth.uid())
  returning * into g;
  insert into group_members (group_id, user_id, role) values (g.id, auth.uid(), 'owner');
  return g;
end $$;

create or replace function public.join_group(p_code text) returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  select * into g from groups where invite_code = upper(trim(p_code));
  if not found then raise exception 'Mã nhóm không đúng'; end if;
  insert into group_members (group_id, user_id) values (g.id, auth.uid())
  on conflict do nothing;
  return g;
end $$;

create or replace function public.leave_group(p_group uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.member_role(p_group) = 'owner'
     and (select count(*) from group_members where group_id = p_group and role = 'owner') = 1
     and (select count(*) from group_members where group_id = p_group) > 1 then
    raise exception 'Hãy giao quyền chủ nhóm cho người khác trước khi rời nhóm';
  end if;
  delete from group_members where group_id = p_group and user_id = auth.uid();
  -- Người cuối cùng rời thì xoá luôn nhóm
  delete from groups where id = p_group and not exists (select 1 from group_members where group_id = p_group);
end $$;

-- Điểm danh hôm nay, hoặc bù cho hôm qua nếu bây giờ chưa tới 10h sáng.
create or replace function public.check_in(p_group uuid, p_note text default null, p_yesterday boolean default false)
returns public.checkins
language plpgsql security definer set search_path = public as $$
declare d date := public.vn_today(); c checkins;
begin
  if not public.is_member(p_group) then raise exception 'Bạn không ở trong nhóm này'; end if;
  if p_yesterday then
    if extract(hour from public.vn_now()) >= 10 then
      raise exception 'Chỉ được điểm danh bù cho hôm qua trước 10 giờ sáng';
    end if;
    d := d - 1;
    if d < (select (joined_at at time zone 'Asia/Ho_Chi_Minh')::date from group_members
            where group_id = p_group and user_id = auth.uid()) then
      raise exception 'Hôm qua bạn chưa vào nhóm';
    end if;
  end if;
  insert into checkins (group_id, user_id, day, note)
  values (p_group, auth.uid(), d, nullif(left(trim(coalesce(p_note, '')), 200), ''))
  on conflict (group_id, user_id, day) do update set note = coalesce(excluded.note, checkins.note)
  returning * into c;
  return c;
end $$;

-- Lỡ tay bấm nhầm: chỉ huỷ được lượt của hôm nay.
create or replace function public.undo_check_in(p_group uuid) returns void
language sql security definer set search_path = public as $$
  delete from checkins where group_id = p_group and user_id = auth.uid() and day = public.vn_today()
$$;

create or replace function public.update_group(
  p_group uuid, p_name text, p_habit text, p_emoji text,
  p_fund_mode text, p_fund_amount integer, p_fund_monthly_cap integer, p_fund_goal text
) returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if public.member_role(p_group) is distinct from 'owner' then raise exception 'Chỉ chủ nhóm được sửa'; end if;
  update groups set
    name = trim(p_name), habit_name = trim(p_habit), habit_emoji = coalesce(nullif(trim(p_emoji), ''), '✅'),
    fund_mode = p_fund_mode, fund_amount = p_fund_amount,
    fund_monthly_cap = p_fund_monthly_cap, fund_goal = nullif(trim(coalesce(p_fund_goal, '')), '')
  where id = p_group returning * into g;
  return g;
end $$;

create or replace function public.set_member_role(p_group uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.member_role(p_group) is distinct from 'owner' then raise exception 'Chỉ chủ nhóm được đổi vai trò'; end if;
  if p_role not in ('owner', 'treasurer', 'member') then raise exception 'Vai trò không hợp lệ'; end if;
  if p_user = auth.uid() and p_role <> 'owner'
     and (select count(*) from group_members where group_id = p_group and role = 'owner') = 1 then
    raise exception 'Nhóm cần ít nhất một chủ nhóm';
  end if;
  update group_members set role = p_role where group_id = p_group and user_id = p_user;
end $$;

create or replace function public.new_invite_code(p_group uuid) returns text
language plpgsql security definer set search_path = public as $$
declare code text := upper(substr(md5(gen_random_uuid()::text), 1, 6));
begin
  if public.member_role(p_group) is distinct from 'owner' then raise exception 'Chỉ chủ nhóm được đổi mã'; end if;
  update groups set invite_code = code where id = p_group;
  return code;
end $$;

-- Số tiền một người góp trong một tháng, theo luật quỹ của nhóm.
-- done: số ngày đã điểm danh; missed: số ngày đã qua mà chưa điểm danh (không tính hôm nay).
create or replace function public.fund_for(g public.groups, done integer, missed integer) returns integer
language sql immutable as $$
  select case g.fund_mode
    when 'per_checkin' then least(done * g.fund_amount, coalesce(g.fund_monthly_cap, 2147483647))
    when 'per_miss' then least(missed * g.fund_amount, coalesce(g.fund_monthly_cap, 2147483647))
    else 0 end
$$;

-- Bảng xếp hạng một tháng (p_month là một ngày bất kỳ trong tháng đó).
-- rate = số ngày đã điểm danh / số ngày cần điểm danh (tối thiểu 7), tính từ ngày vào nhóm,
-- hôm nay chỉ được tính khi đã điểm danh (để buổi sáng không ai bị tụt hạng oan).
create or replace function public.group_stats(p_group uuid, p_month date default null)
returns table (
  user_id uuid, display_name text, avatar text, role text,
  done integer, eligible integer, rate numeric,
  current_streak integer, best_streak integer, total integer,
  fund_month integer, checked_today boolean
)
language plpgsql stable security definer set search_path = public as $$
declare
  g groups;
  today date := public.vn_today();
  m_start date := date_trunc('month', coalesce(p_month, public.vn_today()))::date;
  m_end date := (date_trunc('month', coalesce(p_month, public.vn_today())) + interval '1 month - 1 day')::date;
begin
  if not public.is_member(p_group) then raise exception 'Bạn không ở trong nhóm này'; end if;
  select * into g from groups where id = p_group;
  return query
  with mem as (
    select gm.user_id, gm.role, greatest(m_start, (gm.joined_at at time zone 'Asia/Ho_Chi_Minh')::date) as from_day
    from group_members gm where gm.group_id = p_group
  ),
  c as (select ck.user_id, ck.day from checkins ck where ck.group_id = p_group),
  islands as (
    select x.user_id, max(x.day) as last_day, count(*)::int as len
    from (select c.user_id, c.day, c.day - (row_number() over (partition by c.user_id order by c.day))::int as grp from c) x
    group by x.user_id, x.grp
  ),
  per as (
    select mem.user_id, mem.role, mem.from_day,
      (select count(*)::int from c where c.user_id = mem.user_id and c.day between m_start and m_end) as done,
      exists (select 1 from c where c.user_id = mem.user_id and c.day = today) as today_done,
      -- Số ngày đã qua (trước hôm nay) trong tháng kể từ ngày vào nhóm
      greatest(0, least(m_end, today - 1) - mem.from_day + 1)::int as past_days,
      coalesce((select i.len from islands i where i.user_id = mem.user_id and i.last_day >= today - 1
                order by i.last_day desc limit 1), 0) as cur,
      coalesce((select max(i.len) from islands i where i.user_id = mem.user_id), 0) as best,
      (select count(*)::int from c where c.user_id = mem.user_id) as total
    from mem
  )
  select per.user_id, p.display_name, p.avatar, per.role,
    per.done,
    (per.past_days + case when per.today_done and today between m_start and m_end then 1 else 0 end) as eligible,
    -- Mẫu số tối thiểu 7 ngày (hoặc số ngày đã qua của tháng nếu ít hơn), để người mới vào
    -- làm 1/1 ngày không vượt lên trên người đã làm 7/9 ngày
    case when per.done = 0 then 0
      else round(per.done::numeric / greatest(
        per.past_days + case when per.today_done and today between m_start and m_end then 1 else 0 end,
        least(7, least(m_end, today) - m_start + 1)), 3) end,
    per.cur, per.best, per.total,
    public.fund_for(g, per.done,
      greatest(0, per.past_days - (select count(*)::int from c where c.user_id = per.user_id
                                   and c.day between m_start and least(m_end, today - 1)))),
    per.today_done
  from per join profiles p on p.id = per.user_id;
end $$;

-- Tổng quỹ cam kết của cả nhóm từ trước tới nay (cộng từng tháng để áp đúng mức trần tháng).
create or replace function public.group_fund_total(p_group uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
declare total integer := 0; m date; first_m date;
begin
  if not public.is_member(p_group) then raise exception 'Bạn không ở trong nhóm này'; end if;
  select date_trunc('month', (created_at at time zone 'Asia/Ho_Chi_Minh'))::date into first_m from groups where id = p_group;
  for m in select generate_series(first_m, date_trunc('month', public.vn_today())::date, interval '1 month')::date loop
    total := total + coalesce((select sum(s.fund_month) from public.group_stats(p_group, m) s), 0);
  end loop;
  return total;
end $$;

-- Chỉ người đã đăng nhập được gọi RPC
revoke execute on all functions in schema public from anon, public;
grant execute on function public.handle_new_user() to supabase_auth_admin;
grant execute on function
  public.vn_now(), public.vn_today(), public.create_group(text, text, text), public.join_group(text),
  public.leave_group(uuid), public.check_in(uuid, text, boolean), public.undo_check_in(uuid),
  public.update_group(uuid, text, text, text, text, integer, integer, text),
  public.set_member_role(uuid, uuid, text), public.new_invite_code(uuid),
  public.group_stats(uuid, date), public.group_fund_total(uuid),
  public.is_member(uuid), public.member_role(uuid), public.shares_group(uuid), public.fund_for(public.groups, integer, integer)
to authenticated;
