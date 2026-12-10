// Kết nối Supabase dùng chung cho mọi tính năng cần máy chủ (đăng nhập, Thói quen, Quản trị, cờ tính năng).
// Các tính năng còn lại chạy offline bằng IndexedDB (src/core/db.ts) và không phụ thuộc file này.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null khi bản build chưa cấu hình Supabase: app vẫn chạy, chỉ tắt các phần cần máy chủ. */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } }) : null

export function sb(): SupabaseClient {
  if (!supabase) throw new Error('Chưa cấu hình Supabase')
  return supabase
}

/** Gọi hàm RPC trong Postgres; lỗi được ném ra để màn hình hiển thị bằng errText. */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await sb().rpc(fn, args)
  if (error) throw error
  return data as T
}

/** Lỗi từ máy chủ đã viết sẵn bằng tiếng Việt (raise exception trong SQL); lỗi mạng thì báo chung. */
export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e)
  if (/fetch|network/i.test(m)) return 'Không có mạng. Thử lại khi có kết nối nhé.'
  return m
}
