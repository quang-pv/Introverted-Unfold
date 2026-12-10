// Thang điểm giấc ngủ chung 0–100 cho mỗi đêm (dùng ở tab Giấc ngủ và trong nhóm, nên mọi người chấm như nhau):
//  - Thời lượng 50đ: ngủ 7–9 tiếng được đủ 50; dưới 4 tiếng 0đ; ngủ quá 9 tiếng trừ dần, thấp nhất còn 30
//  - Giờ giấc 30đ: 15đ đi ngủ trước 0h (đến 2h sáng thì về 0) + 15đ đi ngủ đều giờ
//    (lệch không quá 15 phút so với giờ ngủ trung bình các đêm trước của chính mình; lệch 90 phút trở lên thì 0)
//  - Cảm nhận 20đ: mặt cười khi thức dậy 1–5 → 0, 5, 10, 15, 20; không chọn thì tính 10
import { addDays, VN_TZ } from './days'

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

export interface Night {
  day: string // ngày thức dậy
  bed_at: string
  minutes: number
  quality: number | null
}

export interface ScoreParts {
  total: number
  duration: number
  bedtime: number
  regularity: number
  feel: number
}

const clock = (iso: string) => {
  const [h, m] = clockOf(iso).split(':').map(Number)
  return h * 60 + m
}
/** Số phút kể từ 18h tối, để 23:30 (330) và 0:30 (390) so được với nhau */
const sinceEvening = (iso: string) => (clock(iso) - 1080 + 1440) % 1440

export function durationPts(min: number): number {
  if (min >= 420 && min <= 540) return 50
  if (min < 420) return Math.round((50 * Math.max(0, min - 240)) / 180)
  return Math.max(30, Math.round(50 - (min - 540) / 6))
}

export function bedtimePts(evening: number): number {
  if (evening <= 360) return 15
  if (evening >= 480) return 0
  return Math.round((15 * (480 - evening)) / 120)
}

export function regularityPts(evening: number, earlier: number[]): number {
  if (earlier.length < 2) return 15 // chưa đủ đêm để so
  const avg = earlier.reduce((a, b) => a + b, 0) / earlier.length
  const dev = Math.abs(evening - avg)
  if (dev <= 15) return 15
  if (dev >= 90) return 0
  return Math.round((15 * (90 - dev)) / 75)
}

export const feelPts = (q: number | null) => (q == null ? 10 : (q - 1) * 5)

/** Điểm của một đêm, so giờ ngủ với tối đa 7 đêm trước đó của cùng người */
export function scoreNight(n: Night, earlierNights: Night[]): ScoreParts {
  const ev = sinceEvening(n.bed_at)
  const parts = {
    duration: durationPts(n.minutes),
    bedtime: bedtimePts(ev),
    regularity: regularityPts(ev, earlierNights.map((x) => sinceEvening(x.bed_at))),
    feel: feelPts(n.quality),
  }
  return { ...parts, total: parts.duration + parts.bedtime + parts.regularity + parts.feel }
}

/** Chấm điểm mọi đêm của MỘT người: ngày → điểm */
export function scoreAll(nights: Night[]): Map<string, ScoreParts> {
  const sorted = [...nights].sort((a, b) => a.day.localeCompare(b.day))
  const out = new Map<string, ScoreParts>()
  sorted.forEach((n, i) => {
    const earlier = sorted.slice(0, i).filter((x) => x.day >= addDays(n.day, -7))
    out.set(n.day, scoreNight(n, earlier))
  })
  return out
}

/**
 * Điểm tuần: trung bình 7 đêm gần nhất, đêm không ghi tính 0 (để khuyến khích ghi đều).
 * Tuần kết thúc ở hôm nay nếu đã có dữ liệu đêm qua, chưa có thì lùi về hôm qua (đồng bộ có thể đến muộn).
 */
export function weekScore(scores: Map<string, ScoreParts>, today: string): { score: number; nights: number } {
  const end = scores.has(today) ? today : addDays(today, -1)
  let sum = 0
  let nights = 0
  for (let i = 0; i < 7; i++) {
    const s = scores.get(addDays(end, -i))
    if (s) {
      sum += s.total
      nights++
    }
  }
  return { score: Math.round(sum / 7), nights }
}

export type Grade = 'good' | 'ok' | 'low'
export const grade = (score: number): Grade => (score >= 80 ? 'good' : score >= 60 ? 'ok' : 'low')
export const GRADE_LABEL: Record<Grade, string> = { good: 'Tốt', ok: 'Ổn', low: 'Chưa tốt' }
