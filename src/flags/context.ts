import { createContext, useContext } from 'react'
import type { Feature } from '@/app/features'
import type { FlagMap } from './resolve'

export interface FeatureFlags {
  flags: FlagMap
  /** Tính năng có hiện với người đang dùng không */
  isOn: (id: string) => boolean
  /** Toàn bộ tính năng đang hiện, theo thứ tự trong danh sách */
  visible: Feature[]
  /** Mở được trang này không: tính năng đang hiện, hoặc người dùng là quản trị viên (mở được mọi tính năng) */
  canOpen: (id: string) => boolean
  /** Mọi tính năng người này mở được, kể cả tính năng đang ẩn với họ (chỉ khác `visible` với quản trị viên) */
  openable: Feature[]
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
