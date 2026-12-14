import { describe, expect, it } from 'vitest'
import { QUESTIONS, SET_SIZE, SETS } from './questions'
import { SET_MS, advance, answeredInSet, canGoBack, createSession, endSet, firstSpeaker, goBack, isTimeUp, parseSession } from './session'

const start = (mode: 'timed' | 'free' | 'split' = 'timed') => createSession('An', 'Bình', mode, 1)

describe('36 câu hỏi', () => {
  it('có đủ 3 chặng × 12 câu, không trùng, câu nào cũng có ví dụ', () => {
    expect(QUESTIONS).toHaveLength(SETS.length * SET_SIZE)
    expect(new Set(QUESTIONS.map((q) => q.text)).size).toBe(36)
    expect(QUESTIONS.every((q) => q.example.length > 0)).toBe(true)
  })

  it('đổi người trả lời trước sau mỗi câu, kể cả khi bỏ qua', () => {
    const s = start()
    expect(firstSpeaker(s)).toBe(0)
    expect(firstSpeaker(advance(s, true))).toBe(1)
    expect(firstSpeaker(advance(s, false))).toBe(1)
  })

  it('đi hết 36 câu: nghỉ hai lần rồi tới lời kết', () => {
    let s = start()
    const phases: string[] = []
    for (let i = 0; i < 36; i++) {
      s = advance(s, true)
      if (s.phase !== 'play') phases.push(`${i + 1}:${s.phase}`)
      if (s.phase === 'break') s = { ...s, phase: 'play' }
    }
    expect(phases).toEqual(['12:break', '24:break', '36:closing'])
    expect(s.answered).toHaveLength(36)
  })

  it('hết giờ thì sang đầu chặng sau, đồng hồ tính lại', () => {
    const s = endSet({ ...start(), index: 5, spentMs: SET_MS, overtimeOk: true })
    expect(s).toMatchObject({ phase: 'break', index: 12, spentMs: 0, overtimeOk: false })
  })

  it('chỉ báo hết giờ khi có tính giờ và chưa xin nói thêm', () => {
    expect(isTimeUp({ ...start(), spentMs: SET_MS - 1 })).toBe(false)
    expect(isTimeUp({ ...start(), spentMs: SET_MS })).toBe(true)
    expect(isTimeUp({ ...start('split'), spentMs: SET_MS })).toBe(true)
    expect(isTimeUp({ ...start('free'), spentMs: SET_MS })).toBe(false)
    expect(isTimeUp({ ...start(), spentMs: SET_MS, overtimeOk: true })).toBe(false)
  })

  it('câu bỏ qua không tính, quay lại trả lời thì không tính hai lần', () => {
    let s = advance(advance(start(), true), false)
    expect(answeredInSet(s, 0)).toBe(1)
    s = advance(goBack(goBack(s)), true)
    expect(answeredInSet(s, 0)).toBe(1)
  })

  it('không lùi về chặng trước', () => {
    expect(canGoBack(start())).toBe(false)
    expect(canGoBack({ ...start(), index: 12 })).toBe(false)
    expect(goBack({ ...start(), index: 13 }).index).toBe(12)
  })

  it('tên để trống thì dùng tên thay thế', () => {
    expect(createSession(' ', 'Bình ', 'free', 1).names).toEqual(['Người thứ nhất', 'Bình'])
  })

  it('bỏ qua dữ liệu lưu bị hỏng', () => {
    const s = start()
    expect(parseSession(JSON.stringify(s))).toEqual(s)
    for (const bad of [null, '{', '{}', JSON.stringify({ ...s, index: 36 }), JSON.stringify({ ...s, phase: 'x' })]) {
      expect(parseSession(bad)).toBeNull()
    }
  })
})
