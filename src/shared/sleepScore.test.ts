import { describe, expect, it } from 'vitest'
import { bedtimePts, durationPts, feelPts, regularityPts, scoreAll, scoreNight, weekScore, type Night } from './sleepScore'

const night = (day: string, bed: string, minutes: number, quality: number | null = 4): Night => ({
  day, bed_at: `${bed}+07:00`, minutes, quality,
})

describe('thang điểm giấc ngủ', () => {
  it('thời lượng: 7–9 tiếng đủ điểm, thiếu hay thừa đều trừ', () => {
    expect(durationPts(450)).toBe(50)
    expect(durationPts(240)).toBe(0)
    expect(durationPts(330)).toBe(25)
    expect(durationPts(600)).toBe(40)
    expect(durationPts(900)).toBe(30)
  })
  it('giờ đi ngủ: trước 0h đủ điểm, 2h sáng về 0', () => {
    expect(bedtimePts(330)).toBe(15) // 23:30
    expect(bedtimePts(420)).toBe(8) // 1:00
    expect(bedtimePts(480)).toBe(0) // 2:00
  })
  it('đều giờ: so với giờ ngủ trung bình các đêm trước', () => {
    expect(regularityPts(330, [])).toBe(15)
    expect(regularityPts(330, [330, 340])).toBe(15)
    expect(regularityPts(420, [330, 330])).toBe(0)
  })
  it('cảm nhận 1–5 thành 0–20, không chọn tính 10', () => {
    expect(feelPts(5)).toBe(20)
    expect(feelPts(1)).toBe(0)
    expect(feelPts(null)).toBe(10)
  })
  it('một đêm ngủ tốt được trên 90 điểm, qua nửa đêm vẫn tính đúng', () => {
    const s = scoreNight(night('2026-12-10', '2026-12-09T23:30:00', 450, 4), [
      night('2026-12-09', '2026-12-08T23:40:00', 440),
      night('2026-12-08', '2026-12-08T00:10:00', 420),
    ])
    expect(s.total).toBeGreaterThanOrEqual(90)
    expect(s.bedtime).toBe(15)
  })
  it('điểm tuần tính đêm thiếu là 0, chưa có đêm qua thì lùi một ngày', () => {
    const all = scoreAll([
      night('2026-12-09', '2026-12-08T23:00:00', 480, 5),
      night('2026-12-08', '2026-12-07T23:00:00', 480, 5),
    ])
    const w = weekScore(all, '2026-12-10')
    expect(w.nights).toBe(2)
    expect(w.score).toBe(Math.round((all.get('2026-12-09')!.total + all.get('2026-12-08')!.total) / 7))
  })
})
