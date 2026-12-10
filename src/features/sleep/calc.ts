// Tính toán giấc ngủ (thuần, không gọi máy chủ) để dễ kiểm thử. Giờ luôn tính theo giờ Việt Nam (+07:00).
import { addDays, VN_TZ } from '@/shared/days'

/** "23:30" → số phút kể từ 0h */
export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
export const fromMin = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
}

/** Thời lượng ngủ (phút) từ giờ đi ngủ đến giờ dậy; đi ngủ sau giờ dậy nghĩa là ngủ từ hôm trước */
export function duration(bed: string, wake: string): number {
  const d = toMin(wake) - toMin(bed)
  return d > 0 ? d : d + 1440
}

/** Ngày đi ngủ ứng với ngày thức dậy `day` */
export const bedDay = (day: string, bed: string, wake: string) => (toMin(bed) >= toMin(wake) ? addDays(day, -1) : day)

/** Thời điểm ISO giờ Việt Nam */
export const isoVN = (day: string, hhmm: string) => `${day}T${hhmm}:00+07:00`

/** Giờ:phút (giờ Việt Nam) của một thời điểm ISO */
export function clockOf(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: VN_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))
}

/** 435 → "7g 15p" */
export function fmtDur(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  if (!h) return `${m}p`
  return m ? `${h}g ${String(m).padStart(2, '0')}p` : `${h}g`
}

/**
 * Giờ trung bình của các mốc giờ quanh nửa đêm (23:30 và 00:30 trung bình là 00:00, không phải 12:00).
 * Đổi gốc về 12h trưa rồi lấy trung bình bình thường.
 */
export function avgClock(times: string[]): string | null {
  if (!times.length) return null
  const shifted = times.map((t) => (toMin(t) - 720 + 1440) % 1440)
  return fromMin(shifted.reduce((a, b) => a + b, 0) / shifted.length + 720)
}

/** Số đêm liên tiếp gần nhất (tính lùi từ hôm nay, hoặc hôm qua nếu hôm nay chưa có) ngủ đủ mục tiêu */
export function goalStreak(byDay: Map<string, number>, today: string, goalMin: number): number {
  let day = byDay.has(today) ? today : addDays(today, -1)
  let n = 0
  while ((byDay.get(day) ?? 0) >= goalMin) {
    n++
    day = addDays(day, -1)
  }
  return n
}

/** Cảm giác khi thức dậy, điểm 1–5 */
export const QUALITY = ['😫', '😕', '😐', '🙂', '😄']

const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
/** Tên ngắn của một đêm, theo ngày thức dậy */
export function dayLabel(day: string, today: string): string {
  if (day === today) return 'Đêm qua'
  if (day === addDays(today, -1)) return 'Hôm kia'
  const [y, m, d] = day.split('-').map(Number)
  return `${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d}/${m}`
}
