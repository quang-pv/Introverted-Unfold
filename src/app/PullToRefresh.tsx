import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/auth/context'
import { useFeatures } from '@/flags/context'
import { runRefresh } from '@/shared/refresh'

// Kéo xuống ở đầu trang để làm mới: tải lại cờ tính năng, hồ sơ và dữ liệu của trang đang mở.
// Tự viết vì app đã tắt kéo-tải-lại mặc định của trình duyệt (overscroll-behavior: none) để có cảm giác app.

const THRESHOLD = 64 // kéo quá chừng này (px, sau khi đã giảm lực) thì thả ra sẽ làm mới
const MAX = 96

export default function PullToRefresh() {
  const { reload } = useFeatures()
  const { refreshProfile, session } = useAuth()
  const [pull, setPull] = useState(0)
  const [busy, setBusy] = useState(false)
  const start = useRef<number | null>(null)
  const pullRef = useRef(0)
  const busyRef = useRef(false)
  const latest = useRef({ reload, refreshProfile, session })
  useEffect(() => {
    latest.current = { reload, refreshProfile, session }
  })

  useEffect(() => {
    const set = (v: number) => {
      pullRef.current = v
      setPull(v)
    }
    const onStart = (e: TouchEvent) => {
      const t = e.target as Element | null
      // Không kéo khi đang ở giữa trang, đang có màn hình phủ (quét QR) hoặc đang chạm 2 ngón
      if (busyRef.current || window.scrollY > 0 || e.touches.length > 1 || t?.closest('.scan, input, textarea, select')) {
        start.current = null
        return
      }
      start.current = e.touches[0].clientY
    }
    const onMove = (e: TouchEvent) => {
      if (start.current === null) return
      const dy = e.touches[0].clientY - start.current
      if (dy <= 0 || window.scrollY > 0) {
        if (pullRef.current) set(0)
        return
      }
      e.preventDefault() // giữ trang đứng yên trong lúc kéo
      set(Math.min(MAX, dy * 0.5))
    }
    const onEnd = async () => {
      if (start.current === null) return
      start.current = null
      if (pullRef.current < THRESHOLD) return set(0)
      busyRef.current = true
      setBusy(true)
      set(THRESHOLD)
      navigator.vibrate?.(15)
      const { reload, refreshProfile, session } = latest.current
      await Promise.allSettled([
        reload(),
        session ? refreshProfile() : null,
        runRefresh(),
        new Promise((r) => setTimeout(r, 600)), // đủ lâu để người dùng thấy đã làm mới
      ])
      busyRef.current = false
      setBusy(false)
      set(0)
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onEnd)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onEnd)
    }
  }, [])

  const ready = pull >= THRESHOLD
  return (
    <div
      className={`ptr${busy ? ' busy' : ''}${pull === 0 && !busy ? ' idle' : ''}`}
      style={{ transform: `translate(-50%, ${pull - 48}px)`, opacity: Math.min(1, pull / THRESHOLD) }}
      role="status"
      aria-live="polite"
      aria-label={busy ? 'Đang làm mới' : ready ? 'Thả ra để làm mới' : undefined}
    >
      {/* Vẽ bằng SVG có tâm đúng giữa khung (ký tự ⟳ của font bị lệch tâm nên xoay bị lắc) */}
      <svg className="ptr-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
        style={busy ? undefined : { transform: `rotate(${pull * 3}deg)` }}>
        <path d="M12 4a8 8 0 1 0 8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
          style={{ opacity: ready || busy ? 0 : 1 }} />
      </svg>
    </div>
  )
}
