// Màu riêng của từng thói quen (kiểu HabitKit): suy ra cố định từ id nhóm, không cần lưu trên máy chủ.
const PALETTE = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899']

export function habitColor(id: string): string {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

export { addDays, mondayOf, heatStart } from '@/shared/days'
