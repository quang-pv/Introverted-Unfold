// Màu riêng của từng thói quen (kiểu HabitKit): suy ra cố định từ id nhóm, không cần lưu trên máy chủ.
const PALETTE = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899']

export function habitColor(id: string): string {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

/** Ngày YYYY-MM-DD cộng thêm n ngày (tính theo lịch, không lệch múi giờ) */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Thứ Hai của tuần chứa ngày này */
export function mondayOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
  return addDays(day, -dow)
}

/** Ngày đầu tiên hiện trên lưới `weeks` tuần kết thúc ở tuần hiện tại */
export const heatStart = (today: string, weeks: number) => addDays(mondayOf(today), -7 * (weeks - 1))
