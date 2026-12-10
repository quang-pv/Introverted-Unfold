// Các thao tác của quản trị viên. Máy chủ tự kiểm tra quyền (is_admin) trong từng hàm RPC,
// nên dù ai đó gọi thẳng API cũng không đổi được gì nếu không phải quản trị viên.
import { rpc, sb } from '@/lib/supabase'
import type { FlagMap } from '@/flags/resolve'

export interface AdminUser {
  id: string
  display_name: string
  avatar: string
  email: string | null
  is_admin: boolean
  created_at: string
  last_sign_in_at: string | null
  overrides: FlagMap
}

export async function listUsers(): Promise<AdminUser[]> {
  const rows = await rpc<AdminUser[]>('admin_list_users')
  return rows.map((u) => ({ ...u, overrides: u.overrides ?? {} }))
}

/** Cài đặt chung đã lưu (tính năng chưa có dòng nào = đang theo mặc định trong code) */
export async function globalFlags(): Promise<FlagMap> {
  const { data, error } = await sb().from('app_features').select('id, enabled')
  if (error) throw error
  return Object.fromEntries((data ?? []).map((r) => [r.id as string, r.enabled as boolean]))
}

export const setGlobalFeature = (feature: string, enabled: boolean) =>
  rpc<void>('admin_set_feature', { p_feature: feature, p_enabled: enabled })

/** enabled = null: bỏ cài đặt riêng, người này theo cài đặt chung */
export const setUserFeature = (userId: string, feature: string, enabled: boolean | null) =>
  rpc<void>('admin_set_user_feature', { p_user: userId, p_feature: feature, p_enabled: enabled })

export const setAdmin = (userId: string, isAdmin: boolean) =>
  rpc<void>('admin_set_admin', { p_user: userId, p_admin: isAdmin })
