// Dữ liệu giấc ngủ trên Supabase: bảng sleep_logs (chỉ chính chủ đọc/ghi) và các hàm mã đồng bộ cho app Phím tắt.
import { rpc, sb } from '@/lib/supabase'

export interface SleepLog {
  day: string // ngày thức dậy
  bed_at: string
  wake_at: string
  minutes: number
  quality: number | null
  source: 'manual' | 'shortcut'
  note: string | null
}

export async function listSleep(since: string): Promise<SleepLog[]> {
  const { data, error } = await sb()
    .from('sleep_logs')
    .select('day, bed_at, wake_at, minutes, quality, source, note')
    .gte('day', since)
    .order('day', { ascending: false })
  if (error) throw error
  return data as SleepLog[]
}

export async function saveSleep(log: Omit<SleepLog, 'source'>): Promise<void> {
  const { error } = await sb().from('sleep_logs').upsert({ ...log, source: 'manual', updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function deleteSleep(day: string): Promise<void> {
  const { error } = await sb().from('sleep_logs').delete().eq('day', day)
  if (error) throw error
}

export interface TokenStatus {
  active: boolean
  created_at?: string
  last_sync_at?: string | null
}
export const tokenStatus = () => rpc<TokenStatus>('sleep_token_status')
export const newToken = () => rpc<string>('sleep_new_token')
export const revokeToken = () => rpc<void>('sleep_revoke_token')

/** Địa chỉ app Phím tắt gửi dữ liệu tới, và khoá công khai (publishable/anon) Supabase cần trong tiêu đề */
export const SYNC_URL = `${import.meta.env.VITE_SUPABASE_URL ?? ''}/rest/v1/rpc/sleep_sync`
export const SYNC_APIKEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''
