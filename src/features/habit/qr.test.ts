import { describe, expect, it } from 'vitest'
import { codeFromQr } from './qr'

describe('codeFromQr', () => {
  it('đọc mã từ link mời', () => {
    expect(codeFromQr('https://introverted-unfold.vercel.app/habit?join=ab12cd')).toBe('AB12CD')
  })
  it('nhận mã 6 ký tự trần', () => {
    expect(codeFromQr(' XY9Z01 ')).toBe('XY9Z01')
  })
  it('bỏ qua mã QR khác', () => {
    expect(codeFromQr('https://example.com/?q=1')).toBeNull()
    expect(codeFromQr('WIFI:S:home;T:WPA;P:secret;;')).toBeNull()
    expect(codeFromQr('https://x.com/habit?join=TOOLONG1')).toBeNull()
  })
})
