import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { FEATURES } from '@/app/features'
import { useAuth } from '@/auth/context'
import { cachedFeatures, fetchMyFeatures } from './api'
import { FeatureFlagsContext, type FeatureFlags } from './context'
import { isVisible, navFeatures, type FlagMap } from './resolve'

// Tải cờ tính năng mỗi khi đổi người đăng nhập (khách dùng cài đặt chung).
export default function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const { available, session, isAdmin } = useAuth()
  const [flags, setFlags] = useState<FlagMap>(cachedFeatures)
  const userId = session?.user.id ?? null
  const who = userId ?? 'guest'
  // Cờ đã tải cho ai: tránh dùng cờ của khách (lưu trong máy) để quyết định cho người vừa đăng nhập
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!available) return
    try {
      setFlags(await fetchMyFeatures())
    } catch {
      // Mất mạng hoặc máy chủ chưa có bảng cờ: giữ cờ đã lưu
    }
    setLoadedFor(who)
  }, [available, who])

  useEffect(() => {
    if (session === undefined) return // đang kiểm tra phiên đăng nhập
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải cờ từ máy chủ
    reload()
  }, [reload, session, userId])

  const value = useMemo<FeatureFlags>(() => {
    const visible = FEATURES.filter((f) => isVisible(f, flags, isAdmin))
    const ids = new Set(visible.map((f) => f.id))
    const ready = !available || loadedFor === who
    // Quản trị viên mở được mọi tính năng (để kiểm tra trước khi bật cho người khác),
    // nhưng thanh dưới và trang đầu vẫn theo cờ của chính họ.
    const openable = isAdmin ? FEATURES : visible
    const canOpen = (id: string) => isAdmin || ids.has(id)
    return { flags, isOn: (id) => ids.has(id), visible, openable, canOpen, nav: navFeatures(FEATURES, flags, isAdmin), reload, ready }
  }, [flags, isAdmin, reload, available, loadedFor, who])

  return <FeatureFlagsContext.Provider value={value}>{children}</FeatureFlagsContext.Provider>
}
