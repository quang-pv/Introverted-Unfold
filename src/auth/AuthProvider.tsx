import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { clearCache, readCache, writeCache } from '@/shared/cache'
import { getProfile, type Profile } from './api'
import { AuthContext, type AuthState } from './context'

// Giữ phiên đăng nhập và hồ sơ cho toàn app. Chưa đăng nhập vẫn dùng được các tính năng offline.
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null)
      return
    }
    // Có hồ sơ lưu trên máy thì mở app ngay, không chờ máy chủ; bản mới về sẽ thay vào sau
    const cached = readCache<Profile>(`${userId}:profile`)
    if (cached) {
      setProfile(cached)
      setLoadedFor(userId)
    }
    try {
      const p = await getProfile(userId)
      setProfile(p)
      if (p) writeCache(`${userId}:profile`, p)
    } catch {
      // Mất mạng: giữ hồ sơ cũ, lần sau mở app sẽ tải lại
    } finally {
      setLoadedFor(userId)
    }
  }, [userId])

  // Đã đăng xuất: xoá dữ liệu đệm của người trước
  useEffect(() => {
    if (session === null) clearCache()
  }, [session])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải hồ sơ khi đổi người đăng nhập
    refreshProfile()
  }, [refreshProfile])

  const value = useMemo<AuthState>(
    () => ({
      available: !!supabase,
      session,
      profile: userId ? profile : null,
      isAdmin: !!(userId && profile?.is_admin),
      loading: session === undefined || (!!userId && loadedFor !== userId),
      refreshProfile,
    }),
    [session, profile, userId, loadedFor, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
