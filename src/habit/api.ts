// Kết nối Supabase cho tính năng Thói quen. Chỉ phần này cần mạng và đăng nhập;
// mọi tính năng khác của app vẫn chạy offline trên máy như cũ.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } }) : null

export type FundMode = 'per_checkin' | 'per_miss' | 'off'
export type Role = 'owner' | 'treasurer' | 'member'

export interface Profile {
  id: string
  display_name: string
  avatar: string
}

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

function db() {
  if (!supabase) throw new Error('Chưa cấu hình Supabase')
  return supabase
}

// Lỗi từ máy chủ đã viết bằng tiếng Việt (raise exception trong SQL); lỗi khác thì báo chung
export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e)
  if (/fetch|network/i.test(m)) return 'Không có mạng. Thử lại khi có kết nối nhé.'
  return m
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args)
  if (error) throw error
  return data as T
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

// --- Hồ sơ ---
export async function getProfile(id: string): Promise<Profile | null> {
  const { data, error } = await db().from('profiles').select('id, display_name, avatar').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function updateProfile(id: string, display_name: string, avatar: string) {
  const { error } = await db().from('profiles').update({ display_name: display_name.trim(), avatar }).eq('id', id)
  if (error) throw error
}

// --- Nhóm ---
export async function myGroups(userId: string): Promise<(Group & { role: Role })[]> {
  const { data, error } = await db()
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

// --- Điểm danh ---
export const checkIn = (groupId: string, note: string, yesterday = false) =>
  rpc<{ day: string }>('check_in', { p_group: groupId, p_note: note || null, p_yesterday: yesterday })
export const undoCheckIn = (groupId: string) => rpc<void>('undo_check_in', { p_group: groupId })

export async function myDays(groupId: string, userId: string, since: string): Promise<Set<string>> {
  const { data, error } = await db()
    .from('checkins')
    .select('day')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .gte('day', since)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.day as string))
}

export async function todayNotes(groupId: string): Promise<Record<string, string>> {
  const { data, error } = await db()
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
  return `${location.origin}/?tab=habit&join=${code}`
}
