// Phép tính trên ngày dạng YYYY-MM-DD (theo lịch, không lệch múi giờ), dùng chung cho các tính năng.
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

export const VN_TZ = 'Asia/Ho_Chi_Minh'

/** Hôm nay (YYYY-MM-DD) theo giờ Việt Nam, lệch thêm offsetDays ngày */
export function vnToday(offsetDays = 0): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: VN_TZ }).format(new Date(Date.now() + offsetDays * 86_400_000))
}
