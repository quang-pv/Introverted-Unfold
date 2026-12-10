import { describe, expect, it } from 'vitest'
import { isVisible, navFeatures, type FeatureMeta } from './resolve'

const F = (id: string, extra: Partial<FeatureMeta> = {}): FeatureMeta => ({ id, ...extra })

describe('isVisible', () => {
  it('hiện mặc định khi máy chủ chưa có cài đặt', () => {
    expect(isVisible(F('games'), {}, false)).toBe(true)
  })
  it('theo cài đặt máy chủ khi có', () => {
    expect(isVisible(F('games'), { games: false }, false)).toBe(false)
    expect(isVisible(F('beta', { defaultEnabled: false }), { beta: true }, false)).toBe(true)
  })
  it('tính năng mặc định tắt thì ẩn khi chưa bật', () => {
    expect(isVisible(F('beta', { defaultEnabled: false }), {}, false)).toBe(false)
  })
  it('tính năng lõi không tắt được', () => {
    expect(isVisible(F('today', { core: true }), { today: false }, false)).toBe(true)
  })
  it('trang quản trị chỉ quản trị viên thấy, cờ không mở được cho người khác', () => {
    expect(isVisible(F('admin', { adminOnly: true }), { admin: true }, false)).toBe(false)
    expect(isVisible(F('admin', { adminOnly: true }), {}, true)).toBe(true)
  })
})

describe('navFeatures', () => {
  const all = [F('today', { core: true, nav: 0 }), F('games', { nav: 1 }), F('habit', { nav: 2 }),
    F('questions', { nav: 3 }), F('people', { nav: 4 }), F('rules')]
  it('lấy tối đa 4 mục theo thứ tự nav', () => {
    expect(navFeatures(all, {}, false).map((f) => f.id)).toEqual(['today', 'games', 'habit', 'questions'])
  })
  it('mục bị ẩn nhường chỗ cho mục kế tiếp', () => {
    expect(navFeatures(all, { habit: false }, false).map((f) => f.id)).toEqual(['today', 'games', 'questions', 'people'])
  })
})
