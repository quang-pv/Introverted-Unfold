// Truy cập dữ liệu cho tính năng Thói quen (bảng groups, group_members, checkins và các hàm RPC).
import { rpc, sb } from '@/lib/supabase'

export type FundMode = 'per_checkin' | 'per_miss' | 'off'
export type Role = 'owner' | 'treasurer' | 'member'

export interface Group {
  id: string
  name: string
  habit_name: string
  habit_emoji: string
  invite_code: string
  fund_mode: FundMode
  fund_amount: number
  fund_monthly_cap: number | null
  fund_goal: string | null
  track_sleep: boolean
  created_at: string
}

export interface MemberStat {
  user_id: string
  display_name: string
  avatar: string
  role: Role
  done: number
  eligible: number
  rate: number
  current_streak: number
  best_streak: number
  total: number
  fund_month: number
  checked_today: boolean
}

export const ROLE_LABEL: Record<Role, string> = { owner: 'Chủ nhóm', treasurer: 'Thủ quỹ', member: 'Thành viên' }

export const FUND_LABEL: Record<FundMode, string> = {
  per_checkin: 'Góp khi làm',
  per_miss: 'Góp khi lỡ',
  off: 'Tắt quỹ',
}

// --- Ngày theo giờ Việt Nam (máy chủ cũng tính như vậy) ---
const TZ = 'Asia/Ho_Chi_Minh'
export function vnToday(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d) // YYYY-MM-DD
}
export function vnHour(): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(new Date()))
}

export const money = (n: number) => `${n.toLocaleString('vi-VN')}đ`

// --- Nhóm ---
export async function myGroups(userId: string): Promise<(Group & { role: Role })[]> {
  const { data, error } = await sb()
    .from('group_members')
    .select('role, groups(*)')
    .eq('user_id', userId)
    .order('joined_at')
  if (error) throw error
  return (data as unknown as { role: Role; groups: Group }[]).map((r) => ({ ...r.groups, role: r.role }))
}

export const createGroup = (name: string, habit: string, emoji: string) =>
  rpc<Group>('create_group', { p_name: name, p_habit: habit, p_emoji: emoji })
export const joinGroup = (code: string) => rpc<Group>('join_group', { p_code: code })
export const leaveGroup = (groupId: string) => rpc<void>('leave_group', { p_group: groupId })
export const newInviteCode = (groupId: string) => rpc<string>('new_invite_code', { p_group: groupId })
export const setMemberRole = (groupId: string, userId: string, role: Role) =>
  rpc<void>('set_member_role', { p_group: groupId, p_user: userId, p_role: role })

export const updateGroup = (g: Group) =>
  rpc<Group>('update_group', {
    p_group: g.id,
    p_name: g.name,
    p_habit: g.habit_name,
    p_emoji: g.habit_emoji,
    p_fund_mode: g.fund_mode,
    p_fund_amount: g.fund_amount,
    p_fund_monthly_cap: g.fund_monthly_cap,
    p_fund_goal: g.fund_goal,
  })

// --- Giấc ngủ của nhóm (khi chủ nhóm bật theo dõi giấc ngủ) ---
export interface MemberNight {
  user_id: string
  day: string
  bed_at: string
  wake_at: string
  minutes: number
  quality: number | null
}
export const setGroupSleep = (groupId: string, on: boolean) => rpc<void>('set_group_sleep', { p_group: groupId, p_on: on })
export const groupSleep = (groupId: string, since: string) =>
  rpc<MemberNight[]>('group_sleep', { p_group: groupId, p_since: since }).then((r) => r ?? [])

// --- Điểm danh ---
export const checkIn = (groupId: string, note: string, yesterday = false) =>
  rpc<{ day: string }>('check_in', { p_group: groupId, p_note: note || null, p_yesterday: yesterday })
export const undoCheckIn = (groupId: string) => rpc<void>('undo_check_in', { p_group: groupId })

export async function myDays(groupId: string, userId: string, since: string): Promise<Set<string>> {
  const { data, error } = await sb()
    .from('checkins')
    .select('day')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .gte('day', since)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.day as string))
}

export async function todayNotes(groupId: string): Promise<Record<string, string>> {
  const { data, error } = await sb()
    .from('checkins')
    .select('user_id, note')
    .eq('group_id', groupId)
    .eq('day', vnToday())
    .not('note', 'is', null)
  if (error) throw error
  return Object.fromEntries((data ?? []).map((r) => [r.user_id as string, r.note as string]))
}

export async function groupStats(groupId: string, month?: string): Promise<MemberStat[]> {
  const rows = await rpc<MemberStat[]>('group_stats', { p_group: groupId, p_month: month ?? null })
  return rows.map((r) => ({ ...r, rate: Number(r.rate) }))
}

export const groupFundTotal = (groupId: string) => rpc<number>('group_fund_total', { p_group: groupId })

// Xếp hạng: tỉ lệ hoàn thành, rồi số ngày, rồi chuỗi hiện tại
export function rank(stats: MemberStat[]): MemberStat[] {
  return [...stats].sort(
    (a, b) => b.rate - a.rate || b.done - a.done || b.current_streak - a.current_streak ||
      a.display_name.localeCompare(b.display_name, 'vi'),
  )
}

export function inviteLink(code: string) {
  return `${location.origin}/habit?join=${code}`
}

// --- Sổ quỹ: phải góp (tính từ điểm danh) và đã nộp (thủ quỹ ghi) ---
export interface LedgerRow {
  user_id: string
  display_name: string
  avatar: string
  role: Role
  owed: number
  paid: number
}
export interface Payment {
  id: number
  user_id: string
  amount: number
  note: string | null
  paid_on: string
  recorded_by: string | null
  created_at: string
}
export const groupLedger = (groupId: string) =>
  rpc<LedgerRow[]>('group_fund_ledger', { p_group: groupId }).then((r) => r ?? [])

export async function groupPayments(groupId: string): Promise<Payment[]> {
  const { data, error } = await sb()
    .from('fund_payments')
    .select('id, user_id, amount, note, paid_on, recorded_by, created_at')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Payment[]
}
export const recordPayment = (groupId: string, userId: string, amount: number, note: string) =>
  rpc<Payment>('record_payment', { p_group: groupId, p_user: userId, p_amount: amount, p_note: note || null })
export const deletePayment = (id: number) => rpc<void>('delete_payment', { p_id: id })
export const canKeepFund = (role: Role) => role === 'owner' || role === 'treasurer'
