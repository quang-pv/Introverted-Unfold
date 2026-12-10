// Dữ liệu giấc ngủ trên Supabase: bảng sleep_logs (chỉ chính chủ đọc/ghi; nhóm xem qua hàm group_sleep).
import { sb } from '@/lib/supabase'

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
