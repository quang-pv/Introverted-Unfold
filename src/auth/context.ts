import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Profile } from './api'

export interface AuthState {
  /** false khi bản build không có Supabase: app chạy chế độ khách hoàn toàn offline. */
  available: boolean
  /** undefined = đang kiểm tra phiên đăng nhập */
  session: Session | null | undefined
  profile: Profile | null
  isAdmin: boolean
  /** true khi đang kiểm tra phiên hoặc đang tải hồ sơ: chưa nên quyết định ẩn/hiện trang */
  loading: boolean
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthState>({
  available: false,
  session: null,
  profile: null,
  isAdmin: false,
  loading: false,
  refreshProfile: async () => {},
})

export const useAuth = () => useContext(AuthContext)
