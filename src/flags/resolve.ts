// Luật quyết định một tính năng có hiện với người dùng hay không. Không phụ thuộc React để dễ kiểm thử.
//
// Thứ tự ưu tiên:
//   1. adminOnly  → chỉ quản trị viên thấy (ví dụ trang Quản trị)
//   2. core       → luôn hiện, không tắt được (Hôm nay, Tài khoản, Khám phá)
//   3. flags[id]  → giá trị máy chủ trả về: cài đặt riêng của người này, nếu không có thì cài đặt chung
//   4. defaultEnabled của tính năng (mặc định true)

export interface FeatureMeta {
  id: string
  core?: boolean
  adminOnly?: boolean
  defaultEnabled?: boolean
  /** Thứ tự ưu tiên lên thanh dưới: 4 mục đầu đang bật được hiện, mục sau thế chỗ khi có mục bị ẩn. Không có = chỉ nằm trong Khám phá. */
  nav?: number
}

export type FlagMap = Record<string, boolean>

export function isVisible(meta: FeatureMeta, flags: FlagMap, isAdmin: boolean): boolean {
  if (meta.adminOnly) return isAdmin
  if (meta.core) return true
  return flags[meta.id] ?? meta.defaultEnabled ?? true
}

/** Các tính năng lên thanh dưới: đang hiện, có vị trí nav, tối đa `max` mục. */
export function navFeatures<T extends FeatureMeta>(all: T[], flags: FlagMap, isAdmin: boolean, max = 4): T[] {
  return all
    .filter((f) => f.nav !== undefined && isVisible(f, flags, isAdmin))
    .sort((a, b) => a.nav! - b.nav!)
    .slice(0, max)
}
