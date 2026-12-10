// Đọc/ghi cờ tính năng trên máy chủ. Cài đặt chung nằm ở bảng app_features,
// cài đặt riêng từng người ở user_feature_overrides; hàm my_features() trả về kết quả đã gộp.
import { rpc } from '@/lib/supabase'
import type { FlagMap } from './resolve'

const CACHE_KEY = 'noi-chuyen.features'

export async function fetchMyFeatures(): Promise<FlagMap> {
  const rows = await rpc<{ feature_id: string; enabled: boolean }[]>('my_features')
  const map = Object.fromEntries(rows.map((r) => [r.feature_id, r.enabled]))
  localStorage.setItem(CACHE_KEY, JSON.stringify(map))
  return map
}

/** Cờ lần trước, để mở app khi mất mạng vẫn ẩn/hiện đúng */
export function cachedFeatures(): FlagMap {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}')
  } catch {
    return {}
  }
}
