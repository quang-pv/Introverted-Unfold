// DANH SÁCH TÍNH NĂNG: nơi duy nhất cần sửa khi thêm một tính năng mới.
// Thanh dưới, trang Khám phá, điều hướng (URL) và trang Quản trị đều đọc từ đây.
// Xem ARCHITECTURE.md → "Thêm một tính năng".
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { FeatureMeta } from '@/flags/resolve'

export type Tone = 'green' | 'orange' | 'purple' | 'blue' | 'pink' | 'gray'

export interface Feature extends FeatureMeta {
  id: string
  title: string
  /** Tên ngắn trên thanh dưới */
  short?: string
  icon: string
  description: string
  /** Đường dẫn gốc, ví dụ '/habit'. Trang con dùng `${path}/*`. */
  path: string
  /** Tải code của trang (mỗi tính năng là một file JS riêng) */
  load: () => Promise<{ default: ComponentType }>
  /** Trang đã bọc lazy, sinh tự động từ load */
  Page: LazyExoticComponent<ComponentType>
  tone: Tone
  /** Cần đăng nhập: khách sẽ thấy thẻ đăng nhập kèm phần giới thiệu `intro` */
  requiresAuth?: boolean
  intro?: string[]
  /** Nhóm trong trang Khám phá */
  section: 'practice' | 'together' | 'personal'
}

// Các tính năng luyện trò chuyện (Hôm nay, Sổ người, Câu hỏi, Quy tắc) đang để riêng cho chủ app:
// mặc định tắt với mọi người, quản trị viên tự bật cho mình trong trang Quản trị → Người dùng.
// Muốn mở cho mọi người: bật công tắc chung trong Quản trị (không cần sửa code).
const DEFS: Omit<Feature, 'Page'>[] = [
  {
    id: 'today', title: 'Hôm nay', icon: '🏠', path: '/today', tone: 'green', section: 'practice',
    description: 'Cấp độ, chuỗi tuần và thử thách mỗi ngày.',
    load: () => import('@/features/today/TodayPage'), nav: 0, defaultEnabled: false,
  },
  {
    id: 'games', title: 'Trò chơi nhóm', short: 'Trò chơi', icon: '🎲', path: '/games', tone: 'orange', section: 'together',
    description: '6 trò phá băng khi ngồi cùng nhau.',
    load: () => import('@/features/games/GamesPage'), nav: 1,
  },
  {
    id: 'habit', title: 'Thói quen cùng nhóm', short: 'Thói quen', icon: '🔥', path: '/habit', tone: 'pink', section: 'together',
    description: 'Điểm danh mỗi ngày, xếp hạng và quỹ chung.',
    load: () => import('@/features/habit/HabitPage'), nav: 2, requiresAuth: true,
    intro: [
      '🔥 Cả nhóm cùng giữ một thói quen, mỗi ngày điểm danh một lần.',
      '🏆 Xem ai giữ chuỗi dài nhất, ai đều nhất tháng.',
      '💝 Mỗi lượt điểm danh góp một chút vào quỹ chung của nhóm.',
    ],
  },
  {
    id: 'sleep', title: 'Giấc ngủ', icon: '😴', path: '/sleep', tone: 'purple', section: 'personal',
    description: 'Ghi giờ ngủ, giờ dậy mỗi sáng hoặc tự đồng bộ từ iPhone.',
    load: () => import('@/features/sleep/SleepPage'), nav: 2.5, requiresAuth: true,
    intro: [
      '😴 Mỗi sáng ghi giờ đi ngủ và giờ thức dậy, app tự tính số giờ ngủ.',
      '📱 Dùng iPhone? Cài một lần để tự lấy giấc ngủ từ ứng dụng Sức khoẻ.',
      '🔒 Chỉ mình bạn xem được dữ liệu giấc ngủ.',
    ],
  },
  {
    id: 'stats', title: 'Thống kê', icon: '📊', path: '/stats', tone: 'blue', section: 'together',
    description: 'Hôm nay làm được mấy thói quen, chuỗi ngày và lịch sử của bạn.',
    load: () => import('@/features/habit/StatsPage'), nav: -1, requiresAuth: true,
    intro: [
      '📊 Xem hôm nay bạn đã làm được mấy thói quen.',
      '🗓️ Lưới ngày tổng hợp mọi nhóm, ngày nào chăm nhất trong tuần.',
      '🔥 Chuỗi ngày và tỉ lệ hoàn thành từng thói quen.',
    ],
  },
  {
    id: 'people', title: 'Sổ người', icon: '👥', path: '/people', tone: 'blue', section: 'practice',
    description: 'Ghi nhớ điều người khác kể và chuẩn bị trước khi gặp.',
    load: () => import('@/features/people/PeoplePage'), nav: 3, defaultEnabled: false,
  },
  {
    id: 'questions', title: 'Thư viện câu hỏi', short: 'Câu hỏi', icon: '💬', path: '/questions', tone: 'purple', section: 'practice',
    description: '40 câu mở lời theo tình huống, có ví dụ trả lời.',
    load: () => import('@/features/questions/QuestionsPage'), nav: 4, defaultEnabled: false,
  },
  {
    id: 'rules', title: 'Quy tắc trò chuyện', short: 'Quy tắc', icon: '📖', path: '/rules', tone: 'gray', section: 'practice',
    description: '8 quy tắc nhỏ, mỗi tuần tập trung một quy tắc.',
    load: () => import('@/features/rules/RulesPage'), nav: 5, defaultEnabled: false,
  },
  {
    id: 'account', title: 'Tài khoản', icon: '👤', path: '/account', tone: 'gray', section: 'personal',
    description: 'Đăng nhập, tên hiển thị và ảnh đại diện.',
    load: () => import('@/features/account/AccountPage'), core: true,
  },
  {
    id: 'admin', title: 'Quản trị', icon: '🛡️', path: '/admin', tone: 'gray', section: 'personal',
    description: 'Ẩn/hiện tính năng cho mọi người hoặc từng tài khoản.',
    load: () => import('@/features/admin/AdminPage'), adminOnly: true, requiresAuth: true,
  },
]

export const FEATURES: Feature[] = DEFS.map((d) => ({ ...d, Page: lazy(d.load) }))

/** Tải sẵn code mọi tính năng lúc rảnh, để service worker lưu lại và app mở được khi mất mạng */
export function preloadFeatures() {
  for (const f of FEATURES) f.load().catch(() => {})
}

/** Các tính năng quản trị viên bật/tắt được (bỏ phần lõi và phần chỉ dành cho quản trị). */
export const TOGGLEABLE = FEATURES.filter((f) => !f.core && !f.adminOnly)

export const featureById = (id: string) => FEATURES.find((f) => f.id === id)

export const SECTION_LABEL: Record<Feature['section'], string> = {
  practice: 'Luyện tập một mình',
  together: 'Cùng mọi người',
  personal: 'Cá nhân',
}
