-- Giấc ngủ: mỗi người một dòng mỗi đêm (ngày = ngày thức dậy, giờ Việt Nam).
-- Chỉ chính chủ đọc/ghi được. Đồng bộ từ iPhone (app Phím tắt) qua hàm sleep_sync bằng mã đồng bộ riêng,
-- máy chủ chỉ lưu bản băm SHA-256 của mã đó.

create table public.sleep_logs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  bed_at timestamptz not null,
  wake_at timestamptz not null,
  minutes int not null check (minutes between 0 and 1440),
  quality smallint check (quality between 1 and 5),
  source text not null default 'manual' check (source in ('manual', 'shortcut')),
  note text check (char_length(note) <= 200),
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  check (wake_at > bed_at and wake_at - bed_at <= interval '24 hours')
);

alter table public.sleep_logs enable row level security;
create policy "sleep_select_own" on public.sleep_logs for select using (user_id = auth.uid());
create policy "sleep_insert_own" on public.sleep_logs for insert with check (user_id = auth.uid());
create policy "sleep_update_own" on public.sleep_logs for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "sleep_delete_own" on public.sleep_logs for delete using (user_id = auth.uid());
grant select, insert, update, delete on public.sleep_logs to authenticated;

-- Mã đồng bộ: không ai đọc trực tiếp được bảng này (bật RLS, không có policy), chỉ qua các hàm bên dưới.
create table public.sleep_tokens (
  user_id uuid primary key references auth.users on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_sync_at timestamptz
);
alter table public.sleep_tokens enable row level security;

create or replace function public.sleep_hash(t text) returns text
language sql immutable as $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

-- Tạo (hoặc thay) mã đồng bộ cho mình. Mã chỉ trả về đúng một lần.
create or replace function public.sleep_new_token() returns text
language plpgsql security definer set search_path = public as $$
declare
  t text;
begin
  if auth.uid() is null then raise exception 'Bạn cần đăng nhập'; end if;
  t := 'iu_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into sleep_tokens (user_id, token_hash) values (auth.uid(), sleep_hash(t))
  on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now(), last_sync_at = null;
  return t;
end $$;

create or replace function public.sleep_token_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('active', true, 'created_at', created_at, 'last_sync_at', last_sync_at)
       from sleep_tokens where user_id = auth.uid()),
    jsonb_build_object('active', false))
$$;

create or replace function public.sleep_revoke_token() returns void
language sql security definer set search_path = public as $$
  delete from sleep_tokens where user_id = auth.uid()
$$;

-- Nhận dữ liệu từ app Phím tắt. data: mỗi dòng "bắt đầu|kết thúc|loại", thời điểm dạng ISO 8601.
-- Loại "Thức/Awake" bị bỏ; "Trên giường/In Bed" chỉ dùng khi không có mẫu ngủ thật nào.
-- Các mẫu cách nhau dưới 3 tiếng gộp thành một đêm; đêm dưới 90 phút (ngủ trưa) bỏ qua.
-- Đêm đã nhập tay thì giữ nguyên, không ghi đè.
create or replace function public.sleep_sync(token text, data text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  line text;
  parts text[];
  s timestamptz;
  e timestamptz;
  v text;
  has_asleep boolean := false;
  r record;
  c_start timestamptz; c_end timestamptz; c_bed timestamptz; c_minutes int := 0;
  saved jsonb := '[]'::jsonb;
  d date;
begin
  select user_id into uid from sleep_tokens where token_hash = sleep_hash(coalesce(token, ''));
  if uid is null then raise exception 'Mã đồng bộ không đúng hoặc đã bị tắt'; end if;
  if char_length(coalesce(data, '')) > 200000 then raise exception 'Dữ liệu quá lớn'; end if;

  create temp table if not exists _sleep_samples (t0 timestamptz, t1 timestamptz, kind text) on commit drop;
  truncate _sleep_samples;

  foreach line in array regexp_split_to_array(coalesce(data, ''), E'[\\r\\n]+') loop
    parts := string_to_array(line, '|');
    continue when array_length(parts, 1) is distinct from 3;
    begin
      s := trim(parts[1])::timestamptz;
      e := trim(parts[2])::timestamptz;
    exception when others then
      continue;
    end;
    continue when e <= s or e - s > interval '16 hours';
    v := lower(trim(parts[3]));
    insert into _sleep_samples values (s, e,
      case when v ~ '(awake|thức|tỉnh)' then 'awake'
           when v ~ '(in ?bed|giường)' then 'inbed'
           else 'asleep' end);
  end loop;

  select exists (select 1 from _sleep_samples where kind = 'asleep') into has_asleep;

  -- Gộp các khoảng (bỏ chồng lấn) rồi chia thành từng đêm
  for r in
    select t0 as s, t1 as e from _sleep_samples
    where kind = case when has_asleep then 'asleep' else 'inbed' end
    order by t0
  loop
    if c_start is null then
      c_start := r.s; c_end := r.e; c_bed := r.s; c_minutes := 0;
    elsif r.s > c_end + interval '3 hours' then
      -- đóng đêm trước
      c_minutes := c_minutes + (extract(epoch from (c_end - c_start)) / 60)::int;
      d := (c_end at time zone 'Asia/Ho_Chi_Minh')::date;
      if c_minutes >= 90 then
        insert into sleep_logs (user_id, day, bed_at, wake_at, minutes, source)
        values (uid, d, c_bed, c_end, least(c_minutes, 1440), 'shortcut')
        on conflict (user_id, day) do update
          set bed_at = excluded.bed_at, wake_at = excluded.wake_at, minutes = excluded.minutes, updated_at = now()
          where sleep_logs.source = 'shortcut';
        saved := saved || to_jsonb(d);
      end if;
      c_start := r.s; c_end := r.e; c_bed := r.s; c_minutes := 0;
    elsif r.s > c_end then
      c_minutes := c_minutes + (extract(epoch from (c_end - c_start)) / 60)::int;
      c_start := r.s; c_end := r.e;
    else
      c_end := greatest(c_end, r.e);
    end if;
  end loop;

  if c_start is not null then
    c_minutes := c_minutes + (extract(epoch from (c_end - c_start)) / 60)::int;
    d := (c_end at time zone 'Asia/Ho_Chi_Minh')::date;
    if c_minutes >= 90 then
      insert into sleep_logs (user_id, day, bed_at, wake_at, minutes, source)
      values (uid, d, c_bed, c_end, least(c_minutes, 1440), 'shortcut')
      on conflict (user_id, day) do update
        set bed_at = excluded.bed_at, wake_at = excluded.wake_at, minutes = excluded.minutes, updated_at = now()
        where sleep_logs.source = 'shortcut';
      saved := saved || to_jsonb(d);
    end if;
  end if;

  update sleep_tokens set last_sync_at = now() where user_id = uid;
  return jsonb_build_object('ok', true, 'nights', saved);
end $$;

revoke all on function public.sleep_sync(text, text) from public;
grant execute on function public.sleep_sync(text, text) to anon, authenticated;
revoke all on function public.sleep_new_token() from public, anon;
grant execute on function public.sleep_new_token() to authenticated;
revoke all on function public.sleep_token_status() from public, anon;
grant execute on function public.sleep_token_status() to authenticated;
revoke all on function public.sleep_revoke_token() from public, anon;
grant execute on function public.sleep_revoke_token() to authenticated;
