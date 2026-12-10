import { addDays, heatStart } from '@/shared/days'

// Lưới ô vuông theo tuần (cột = tuần, hàng = T2 → CN), giống HabitKit/GitHub.
// value(day) từ 0 đến 1: 0 là chưa làm, 1 là làm đủ. Màu lấy từ biến CSS --hc của thẻ cha.
export default function Heatmap({ today, weeks, value, label }: {
  today: string
  weeks: number
  value: (day: string) => number
  label: string
}) {
  const start = heatStart(today, weeks)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i))
  return (
    <div className="heat" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }} role="img" aria-label={label}>
      {cells.map((d) => {
        if (d > today) return <span key={d} className="heat-cell future" />
        const v = Math.max(0, Math.min(1, value(d)))
        return (
          <span
            key={d}
            className={`heat-cell${v > 0 ? ' on' : ''}${d === today ? ' now' : ''}`}
            style={v > 0 && v < 1 ? { opacity: 0.35 + 0.65 * v } : undefined}
          />
        )
      })}
    </div>
  )
}
