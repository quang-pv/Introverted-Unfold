import { useEffect } from 'react'

/** Giữ màn hình sáng khi điện thoại nằm giữa bàn. Máy không hỗ trợ thì thôi, không báo lỗi. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const l = await navigator.wakeLock.request('screen')
        if (stopped) l.release().catch(() => {})
        else lock = l
      } catch {
        // Pin yếu hoặc bị từ chối: màn hình tắt như bình thường
      }
    }
    request()
    // Trình duyệt tự nhả khoá khi app bị ẩn, nên xin lại lúc quay về
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => {})
    }
  }, [on])
}
