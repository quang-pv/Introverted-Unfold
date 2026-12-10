-- Quản trị viên và cờ tính năng (ẩn/hiện tính năng cho mọi người hoặc từng tài khoản).
--
-- Cách hiểu:
--   * app_features: cài đặt chung. Tính năng chưa có dòng nào = theo mặc định trong code (src/app/features.ts).
--   * user_feature_overrides: cài đặt riêng cho một người, luôn thắng cài đặt chung.
--   * my_features(): kết quả đã gộp cho người đang dùng (khách chưa đăng nhập chỉ nhận cài đặt chung).
--   * Mọi thay đổi đi qua hàm admin_*, mỗi hàm tự kiểm tra is_admin.
--
-- Chỉ định quản trị viên đầu tiên (chạy một lần trong SQL Editor, sau khi người đó đã đăng nhập app ít nhất một lần):
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'email-cua-ban@gmail.com');

-- ---------- Quản trị viên ----------
alter table public.profiles add column is_admin boolean not null default false;

-- Người dùng chỉ được sửa tên và avatar của mình, không tự phong quản trị
revoke update on public.profiles from authenticated, anon;
grant update (display_name, avatar) on public.profiles to authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

-- ---------- Cờ tính năng ----------
create table public.app_features (
  id text primary key check (id ~ '^[a-z][a-z0-9_-]{1,40}$'),
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles on delete set null
);

create table public.user_feature_overrides (
  user_id uuid not null references public.profiles on delete cascade,
  feature_id text not null check (feature_id ~ '^[a-z][a-z0-9_-]{1,40}$'),
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, feature_id)
);

alter table public.app_features enable row level security;
alter table public.user_feature_overrides enable row level security;

create policy "ai cũng đọc được cài đặt chung" on public.app_features
  for select to anon, authenticated using (true);
create policy "xem cài đặt riêng của mình" on public.user_feature_overrides
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Cờ đã gộp cho người đang dùng
create or replace function public.my_features()
returns table (feature_id text, enabled boolean)
language sql stable security definer set search_path = public as $$
  select f.id, coalesce(o.enabled, f.enabled)
  from app_features f
  left join user_feature_overrides o on o.feature_id = f.id and o.user_id = auth.uid()
  union all
  select o.feature_id, o.enabled
  from user_feature_overrides o
  where o.user_id = auth.uid() and not exists (select 1 from app_features f where f.id = o.feature_id)
$$;

-- Dùng trong các hàm của từng tính năng để chặn cả khi gọi thẳng API.
-- Tính năng chưa có cài đặt nào thì coi như đang bật.
create or replace function public.feature_enabled(p_feature text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select enabled from user_feature_overrides where user_id = auth.uid() and feature_id = p_feature),
    (select enabled from app_features where id = p_feature),
    true
  )
$$;

-- ---------- Hàm cho quản trị viên ----------
create or replace function public.admin_set_feature(p_feature text, p_enabled boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên được làm việc này'; end if;
  insert into app_features (id, enabled, updated_by) values (p_feature, p_enabled, auth.uid())
  on conflict (id) do update set enabled = excluded.enabled, updated_at = now(), updated_by = auth.uid();
end $$;

create or replace function public.admin_set_user_feature(p_user uuid, p_feature text, p_enabled boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên được làm việc này'; end if;
  if p_enabled is null then
    delete from user_feature_overrides where user_id = p_user and feature_id = p_feature;
  else
    insert into user_feature_overrides (user_id, feature_id, enabled) values (p_user, p_feature, p_enabled)
    on conflict (user_id, feature_id) do update set enabled = excluded.enabled, updated_at = now();
  end if;
end $$;

create or replace function public.admin_set_admin(p_user uuid, p_admin boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên được làm việc này'; end if;
  if not p_admin and (select count(*) from profiles where is_admin) <= 1
     and (select is_admin from profiles where id = p_user) then
    raise exception 'Cần giữ ít nhất một quản trị viên';
  end if;
  update profiles set is_admin = p_admin where id = p_user;
end $$;

create or replace function public.admin_list_users()
returns table (
  id uuid, display_name text, avatar text, email text, is_admin boolean,
  created_at timestamptz, last_sign_in_at timestamptz, overrides jsonb
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên được làm việc này'; end if;
  return query
  select p.id, p.display_name, p.avatar, u.email::text, p.is_admin, p.created_at, u.last_sign_in_at,
    coalesce((select jsonb_object_agg(o.feature_id, o.enabled) from user_feature_overrides o where o.user_id = p.id), '{}'::jsonb)
  from profiles p join auth.users u on u.id = p.id
  order by u.last_sign_in_at desc nulls last;
end $$;

-- ---------- Tính năng Thói quen tôn trọng cờ 'habit' ở phía máy chủ ----------
create or replace function public.create_group(p_name text, p_habit text, p_emoji text default '✅')
returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  if not public.feature_enabled('habit') then raise exception 'Tính năng này đang tắt với tài khoản của bạn'; end if;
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
  if not public.feature_enabled('habit') then raise exception 'Tính năng này đang tắt với tài khoản của bạn'; end if;
  select * into g from groups where invite_code = upper(trim(p_code));
  if not found then raise exception 'Mã nhóm không đúng'; end if;
  insert into group_members (group_id, user_id) values (g.id, auth.uid())
  on conflict do nothing;
  return g;
end $$;

create or replace function public.check_in(p_group uuid, p_note text default null, p_yesterday boolean default false)
returns public.checkins
language plpgsql security definer set search_path = public as $$
declare d date := public.vn_today(); c checkins;
begin
  if not public.is_member(p_group) then raise exception 'Bạn không ở trong nhóm này'; end if;
  if not public.feature_enabled('habit') then raise exception 'Tính năng này đang tắt với tài khoản của bạn'; end if;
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

-- ---------- Quyền gọi hàm ----------
revoke execute on function
  public.is_admin(), public.my_features(), public.feature_enabled(text),
  public.admin_set_feature(text, boolean), public.admin_set_user_feature(uuid, text, boolean),
  public.admin_set_admin(uuid, boolean), public.admin_list_users()
from public, anon;
grant execute on function public.my_features() to anon, authenticated;
grant execute on function
  public.is_admin(), public.feature_enabled(text),
  public.admin_set_feature(text, boolean), public.admin_set_user_feature(uuid, text, boolean),
  public.admin_set_admin(uuid, boolean), public.admin_list_users()
to authenticated;
