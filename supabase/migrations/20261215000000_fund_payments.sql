-- Sổ quỹ: thủ quỹ (hoặc chủ nhóm) ghi lại mỗi lần một người nộp tiền.
-- Số "phải góp" vẫn được TÍNH từ lượt điểm danh (group_stats); bảng này chỉ lưu số đã nộp.
-- Chạy được nhiều lần.

create table if not exists public.fund_payments (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  amount integer not null check (amount between -100000000 and 100000000 and amount <> 0),
  note text check (char_length(note) <= 200),
  paid_on date not null default public.vn_today(),
  recorded_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists fund_payments_group_idx on public.fund_payments (group_id, user_id);

alter table public.fund_payments enable row level security;
drop policy if exists "thành viên xem sổ quỹ" on public.fund_payments;
create policy "thành viên xem sổ quỹ" on public.fund_payments
  for select to authenticated using (public.is_member(group_id));

-- Ghi một lần nộp (số âm = trả lại / sửa sai). Chỉ thủ quỹ hoặc chủ nhóm.
create or replace function public.record_payment(p_group uuid, p_user uuid, p_amount integer, p_note text default null)
returns public.fund_payments
language plpgsql security definer set search_path = public as $$
declare r fund_payments;
begin
  if coalesce(public.member_role(p_group), '') not in ('owner', 'treasurer') then
    raise exception 'Chỉ thủ quỹ hoặc chủ nhóm được ghi tiền nộp';
  end if;
  if not exists (select 1 from group_members where group_id = p_group and user_id = p_user) then
    raise exception 'Người này không ở trong nhóm';
  end if;
  if p_amount is null or p_amount = 0 then raise exception 'Số tiền phải khác 0'; end if;
  insert into fund_payments (group_id, user_id, amount, note, recorded_by)
  values (p_group, p_user, p_amount, nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning * into r;
  return r;
end $$;

create or replace function public.delete_payment(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  select group_id into gid from fund_payments where id = p_id;
  if gid is null then raise exception 'Không tìm thấy lần nộp này'; end if;
  if coalesce(public.member_role(gid), '') not in ('owner', 'treasurer') then
    raise exception 'Chỉ thủ quỹ hoặc chủ nhóm được xoá';
  end if;
  delete from fund_payments where id = p_id;
end $$;

-- Sổ quỹ từng người: phải góp (cộng mọi tháng, áp đúng mức trần tháng) và đã nộp.
-- group_stats tự báo lỗi nếu người gọi không ở trong nhóm.
create or replace function public.group_fund_ledger(p_group uuid)
returns table (user_id uuid, display_name text, avatar text, role text, owed integer, paid integer)
language sql stable security definer set search_path = public as $$
  with months as (
    select generate_series(
      date_trunc('month', (g.created_at at time zone 'Asia/Ho_Chi_Minh'))::date,
      date_trunc('month', public.vn_today())::date, interval '1 month')::date as m
    from groups g where g.id = p_group
  ),
  owed as (
    select s.user_id as uid, sum(s.fund_month)::int as amt
    from months cross join lateral public.group_stats(p_group, months.m) s
    group by s.user_id
  )
  select gm.user_id, p.display_name, p.avatar, gm.role,
    coalesce((select o.amt from owed o where o.uid = gm.user_id), 0),
    coalesce((select sum(fp.amount)::int from fund_payments fp where fp.group_id = p_group and fp.user_id = gm.user_id), 0)
  from group_members gm join profiles p on p.id = gm.user_id
  where gm.group_id = p_group and public.is_member(p_group)
$$;

revoke execute on function public.record_payment(uuid, uuid, integer, text), public.delete_payment(bigint),
  public.group_fund_ledger(uuid) from anon, public;
grant execute on function public.record_payment(uuid, uuid, integer, text), public.delete_payment(bigint),
  public.group_fund_ledger(uuid) to authenticated;
