import { createContext, useContext } from 'react'
import type { Feature } from '@/app/features'
import type { FlagMap } from './resolve'

export interface FeatureFlags {
  flags: FlagMap
  /** Tính năng có hiện với người đang dùng không */
  isOn: (id: string) => boolean
  /** Toàn bộ tính năng đang hiện, theo thứ tự trong danh sách */
  visible: Feature[]
  /** Các mục trên thanh dưới */
  nav: Feature[]
  reload: () => Promise<void>
  /** Đã có cờ của người đang dùng (từ máy chủ, hoặc máy chủ không trả lời được) */
  ready: boolean
}

export const FeatureFlagsContext = createContext<FeatureFlags | null>(null)

export function useFeatures(): FeatureFlags {
  const v = useContext(FeatureFlagsContext)
  if (!v) throw new Error('useFeatures phải nằm trong FeatureFlagsProvider')
  return v
}
