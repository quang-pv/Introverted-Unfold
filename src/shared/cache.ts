// Bộ nhớ đệm trên máy (localStorage): mở trang là hiện ngay dữ liệu lần trước, rồi tải bản mới từ máy chủ ở nền.
// Mỗi mục gắn với một người dùng; đăng xuất thì xoá hết để máy dùng chung không lộ dữ liệu.
const PREFIX = 'iu.cache.'

// JSON không giữ được Set, nên đổi Set thành { $set: [...] } khi lưu và đổi lại khi đọc
const replacer = (_k: string, v: unknown) => (v instanceof Set ? { $set: [...v] } : v)
const reviver = (_k: string, v: unknown) =>
  v && typeof v === 'object' && Array.isArray((v as { $set?: unknown }).$set) ? new Set((v as { $set: unknown[] }).$set) : v

export function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw, reviver) as T) : null
  } catch {
    return null
  }
}

export function writeCache(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value, replacer))
  } catch {
    // Hết chỗ lưu hoặc chế độ riêng tư: bỏ qua, lần sau tải từ máy chủ như thường
  }
}

export function clearCache() {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
  for (const k of keys) if (k?.startsWith(PREFIX)) localStorage.removeItem(k)
}
