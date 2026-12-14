// Hệ thống điểm cho cảm giác "chơi game": XP, cấp, chuỗi tuần, huy hiệu, thử thách hằng ngày.
// Chỉ cộng điểm cho việc thật (ghi chú, hỏi lại, chơi nhóm, làm thử thách), không cộng cho việc mở app.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'

export const XP = {
  addPerson: 5,
  note: 5,
  followUpAdd: 3,
  followUpDone: 10,
  prepare: 5,
  groupCard: 2,
  groupSession: 10,
  challenge: 15,
  customQuestion: 3,
  habitCheckin: 5,
  closenessSet: 10,
  closenessDone: 20,
} as const

export const LEVELS = [
  { xp: 0, name: 'Người mới bắt đầu', icon: '🌱' },
  { xp: 50, name: 'Người bắt chuyện', icon: '🌿' },
  { xp: 150, name: 'Người biết hỏi', icon: '🌳' },
  { xp: 300, name: 'Người lắng nghe', icon: '🌻' },
  { xp: 500, name: 'Người kết nối', icon: '🌟' },
  { xp: 800, name: 'Người giữ lửa', icon: '🔥' },
  { xp: 1200, name: 'Người truyền cảm hứng', icon: '🏆' },
]

export function levelOf(xp: number) {
  let index = 0
  LEVELS.forEach((l, i) => {
    if (xp >= l.xp) index = i
  })
  return { index, ...LEVELS[index], next: LEVELS[index + 1] ?? null }
}

const pad = (n: number) => String(n).padStart(2, '0')
export function dayKey(ts = Date.now()) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Thứ Hai đầu tuần, lúc 0 giờ
function weekStart(ts: number) {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}
const WEEK = 7 * 86_400_000

// --- Thông báo nổi ---
export type ToastKind = 'xp' | 'level' | 'badge'
export function toast(text: string, kind: ToastKind = 'xp') {
  window.dispatchEvent(new CustomEvent('noi-toast', { detail: { text, kind } }))
}

async function totalXp() {
  let sum = 0
  await db.events.each((e) => {
    sum += e.xp
  })
  return sum
}

const inflight = new Set<string>()

export async function award(type: string, xp: number, label: string, key?: string) {
  if (key) {
    // Chặn hai lần gọi cùng lúc (ví dụ effect chạy hai lần) cộng trùng điểm
    if (inflight.has(key)) return
    inflight.add(key)
  }
  try {
    if (key && (await db.events.where('key').equals(key).count()) > 0) return
    await addXp(type, xp, label, key)
  } finally {
    if (key) inflight.delete(key)
  }
}

async function addXp(type: string, xp: number, label: string, key?: string) {
  const before = await totalXp()
  await db.events.add({ type, xp, at: Date.now(), key })
  navigator.vibrate?.(15)
  toast(`+${xp} XP · ${label}`)
  const lb = levelOf(before)
  const la = levelOf(before + xp)
  if (la.index > lb.index) toast(`${la.icon} Lên cấp: ${la.name}!`, 'level')
  await checkAchievements()
}

// Dùng chung cho Sổ người và Chuẩn bị. Mỗi việc hỏi lại chỉ được cộng điểm một lần.
export async function toggleFollowUp(id: number, done: boolean) {
  await db.followUps.update(id, { done })
  if (done) await award('followUpDone', XP.followUpDone, 'Đã hỏi lại', `fu:${id}`)
}

// --- Huy hiệu ---
export interface Stats {
  people: number
  notes: number
  followUpsDone: number
  groupCards: number
  challenges: number
  fullFord: number
  streak: number
}

export const ACHIEVEMENTS: { id: string; icon: string; title: string; desc: string; goal: number; value: (s: Stats) => number }[] = [
  { id: 'first-person', icon: '👋', title: 'Người đầu tiên', desc: 'Thêm một người vào sổ', goal: 1, value: (s) => s.people },
  { id: 'circle', icon: '🫂', title: 'Vòng tròn nhỏ', desc: 'Có 5 người trong sổ', goal: 5, value: (s) => s.people },
  { id: 'listener', icon: '👂', title: 'Tai thính', desc: 'Ghi lại 10 điều người khác kể', goal: 10, value: (s) => s.notes },
  { id: 'came-back', icon: '🔁', title: 'Nhớ để hỏi lại', desc: 'Hỏi lại 5 điều đã hẹn', goal: 5, value: (s) => s.followUpsDone },
  { id: 'ford', icon: '🧩', title: 'Hiểu trọn', desc: 'Biết đủ 4 mảng về một người', goal: 1, value: (s) => s.fullFord },
  { id: 'icebreaker', icon: '🧊', title: 'Phá băng', desc: 'Chơi 10 thẻ cùng nhóm', goal: 10, value: (s) => s.groupCards },
  { id: 'brave', icon: '💪', title: 'Dũng cảm', desc: 'Hoàn thành 7 thử thách', goal: 7, value: (s) => s.challenges },
  { id: 'streak3', icon: '🔥', title: 'Giữ lửa', desc: '3 tuần liên tiếp có luyện tập', goal: 3, value: (s) => s.streak },
]

function streakWeeks(times: number[]) {
  const weeks = new Set(times.map(weekStart))
  let w = weekStart(Date.now())
  // Tuần này chưa làm gì thì chuỗi vẫn chưa đứt: tính từ tuần trước
  if (!weeks.has(w)) w -= WEEK
  let n = 0
  while (weeks.has(w)) {
    n++
    w -= WEEK
  }
  return n
}

export async function getStats(): Promise<Stats> {
  const events = await db.events.toArray()
  const notes = await db.notes.toArray()
  const tagsByPerson = new Map<number, Set<string>>()
  for (const n of notes) {
    if (!tagsByPerson.has(n.personId)) tagsByPerson.set(n.personId, new Set())
    tagsByPerson.get(n.personId)!.add(n.tag)
  }
  const count = (t: string) => events.filter((e) => e.type === t).length
  return {
    people: await db.people.count(),
    notes: notes.length,
    followUpsDone: count('followUpDone'),
    groupCards: count('groupCard'),
    challenges: count('challenge'),
    fullFord: [...tagsByPerson.values()].filter((s) => s.size === 4).length,
    streak: streakWeeks(events.map((e) => e.at)),
  }
}

const BADGES_KEY = 'noi-chuyen.badges'
export async function checkAchievements() {
  const stats = await getStats()
  const seen = new Set<string>(JSON.parse(localStorage.getItem(BADGES_KEY) ?? '[]'))
  for (const a of ACHIEVEMENTS) {
    if (a.value(stats) >= a.goal && !seen.has(a.id)) {
      seen.add(a.id)
      toast(`${a.icon} Huy hiệu mới: ${a.title}`, 'badge')
    }
  }
  localStorage.setItem(BADGES_KEY, JSON.stringify([...seen]))
}

// --- Thử thách hằng ngày ---
export const CHALLENGES = [
  'Hỏi một câu nối tiếp trong một cuộc trò chuyện hôm nay.',
  'Chào và hỏi thăm một người bạn ít khi nói chuyện.',
  'Gọi tên người đối diện ít nhất một lần khi nói chuyện.',
  'Khen một điều cụ thể ở ai đó (không phải ngoại hình).',
  'Nhắn tin hỏi thăm một người bạn lâu chưa liên lạc.',
  'Hỏi ai đó: "Dạo này điều gì làm bạn vui nhất?"',
  'Kể một chuyện nhỏ, cụ thể về ngày của bạn cho một người.',
  'Nghe hết câu trả lời, tóm tắt lại một câu rồi mới nói tiếp.',
  'Hỏi lại một điều ai đó từng kể với bạn.',
  'Trong nhóm, hỏi người ít nói nhất: "Còn bạn thì sao?"',
  'Ghi vào Sổ người một điều bạn vừa biết thêm về ai đó.',
  'Nói với người bán hàng hoặc bác bảo vệ thêm một câu ngoài "cảm ơn".',
  'Xin ai đó một gợi ý: quán ăn, sách hoặc phim.',
  'Mỉm cười và chào trước một người bạn gặp hôm nay.',
  'Thử một câu hỏi 🟡 với một người đã khá quen.',
  'Kết thúc một cuộc trò chuyện bằng một hẹn cụ thể.',
  'Cất điện thoại trong cả một bữa ăn cùng người khác.',
  'Hỏi "Sao bạn lại chọn cách đó?" khi ai đó kể chuyện.',
  'Chia sẻ một điều bạn đang học hoặc muốn thử.',
  'Rủ một người đi cà phê hoặc ăn trưa cùng.',
  'Cảm ơn ai đó vì một việc cụ thể họ đã làm.',
]

export function challengeFor(ts: number, offset = 0) {
  const day = Math.floor((ts - new Date(ts).getTimezoneOffset() * 60_000) / 86_400_000)
  return CHALLENGES[(day + offset) % CHALLENGES.length]
}

// --- Dữ liệu cho màn Hôm nay ---
export function useProgress() {
  return useLiveQuery(async () => {
    const events = await db.events.toArray()
    const xp = events.reduce((s, e) => s + e.xp, 0)
    const stats = await getStats()
    const start = weekStart(Date.now())
    const weekDays = Array.from({ length: 7 }, (_, i) =>
      events.some((e) => e.at >= start + i * 86_400_000 && e.at < start + (i + 1) * 86_400_000),
    )
    const today = dayKey()
    return {
      xp,
      level: levelOf(xp),
      stats,
      weekDays,
      challengeDone: events.some((e) => e.key === `challenge:${today}`),
    }
  }, [])
}
