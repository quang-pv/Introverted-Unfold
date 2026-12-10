import type { ReactNode } from 'react'
import Heatmap from '@/shared/ui/Heatmap'

// Thẻ thói quen kiểu HabitKit: ô biểu tượng màu, tên, nút ✓ bên phải, lưới ngày đã làm bên dưới.
export default function HabitCard({ emoji, title, subtitle, color, days, today, weeks = 20, done, busy, onCheck, onOpen, children }: {
  emoji: string
  title: string
  subtitle?: ReactNode
  color: string
  days: Set<string>
  today: string
  weeks?: number
  done: boolean
  busy?: boolean
  onCheck: () => void
  onOpen?: () => void
  children?: ReactNode
}) {
  const head = (
    <>
      <span className="hk-icon" aria-hidden="true">{emoji}</span>
      <span className="hk-text">
        <b className="hk-title">{title}</b>
        {subtitle && <span className="hk-sub">{subtitle}</span>}
      </span>
    </>
  )
  return (
    <div className={`hk-card${done ? ' done' : ''}`} style={{ '--hc': color } as React.CSSProperties}>
      <div className="hk-top">
        {onOpen ? <button className="hk-main" onClick={onOpen}>{head}</button> : <div className="hk-main">{head}</div>}
        <button
          className="hk-check"
          onClick={onCheck}
          disabled={busy || done}
          aria-pressed={done}
          aria-label={done ? `Đã điểm danh ${title} hôm nay` : `Điểm danh ${title} hôm nay`}
        >
          {busy ? '…' : (
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>
      {onOpen ? (
        <button className="hk-heat-btn" onClick={onOpen} aria-label={`Mở ${title}`}>
          <Heatmap today={today} weeks={weeks} value={(d) => (days.has(d) ? 1 : 0)} label={`${days.size} ngày đã làm trong ${weeks} tuần qua`} />
        </button>
      ) : (
        <Heatmap today={today} weeks={weeks} value={(d) => (days.has(d) ? 1 : 0)} label={`${days.size} ngày đã làm trong ${weeks} tuần qua`} />
      )}
      {children}
    </div>
  )
}
