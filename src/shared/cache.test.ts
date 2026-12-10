import { beforeEach, describe, expect, it } from 'vitest'
import { clearCache, readCache, writeCache } from './cache'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size },
  } as Storage
})

describe('cache', () => {
  it('giữ nguyên Set khi lưu rồi đọc lại', () => {
    writeCache('u1:x', { a: 1, days: new Set(['2026-12-01', '2026-12-02']) })
    const got = readCache<{ a: number; days: Set<string> }>('u1:x')!
    expect(got.a).toBe(1)
    expect(got.days).toBeInstanceOf(Set)
    expect(got.days.has('2026-12-02')).toBe(true)
  })
  it('trả null khi chưa có hoặc dữ liệu hỏng', () => {
    expect(readCache('none')).toBeNull()
    store.set('iu.cache.bad', '{oops')
    expect(readCache('bad')).toBeNull()
  })
  it('đăng xuất xoá hết dữ liệu đệm, giữ cài đặt khác', () => {
    writeCache('u1:a', 1)
    writeCache('u1:b', 2)
    store.set('iu.sleep-goal', '8')
    clearCache()
    expect(readCache('u1:a')).toBeNull()
    expect(store.get('iu.sleep-goal')).toBe('8')
  })
})
