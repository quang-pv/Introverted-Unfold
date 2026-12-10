import { describe, expect, it } from 'vitest'
import { avgClock, bedDay, duration, fmtDur, goalStreak } from './calc'

describe('giấc ngủ', () => {
  it('tính thời lượng qua nửa đêm', () => {
    expect(duration('23:30', '06:45')).toBe(435)
    expect(duration('01:00', '08:00')).toBe(420)
  })
  it('ngày đi ngủ là hôm trước nếu ngủ trước nửa đêm', () => {
    expect(bedDay('2026-12-10', '23:30', '06:45')).toBe('2026-12-09')
    expect(bedDay('2026-12-10', '00:30', '06:45')).toBe('2026-12-10')
  })
  it('giờ trung bình quanh nửa đêm', () => {
    expect(avgClock(['23:30', '00:30'])).toBe('00:00')
    expect(avgClock(['06:00', '07:00'])).toBe('06:30')
  })
  it('định dạng thời lượng', () => {
    expect(fmtDur(435)).toBe('7g 15p')
    expect(fmtDur(480)).toBe('8g')
    expect(fmtDur(45)).toBe('45p')
  })
  it('chuỗi đêm ngủ đủ', () => {
    const m = new Map([['2026-12-10', 480], ['2026-12-09', 500], ['2026-12-08', 300]])
    expect(goalStreak(m, '2026-12-10', 450)).toBe(2)
    expect(goalStreak(m, '2026-12-11', 450)).toBe(2)
  })
})
