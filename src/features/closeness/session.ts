// Luật của một buổi 36 câu hỏi. Không phụ thuộc React để dễ kiểm thử.
// Chỉ lưu tên, vị trí đang chơi và thời gian. Không bao giờ lưu câu trả lời.
import { QUESTIONS, SET_SIZE, SETS } from './questions'

/** timed: 3 chặng × 15 phút liền nhau · free: không tính giờ · split: mỗi buổi một chặng */
export type Mode = 'timed' | 'free' | 'split'
/** play: đang hỏi · break: nghỉ giữa hai chặng · closing: lời kết */
export type Phase = 'play' | 'break' | 'closing'

export interface Session {
  id: number
  names: [string, string]
  mode: Mode
  phase: Phase
  /** Câu đang hỏi, 0–35. Khi nghỉ: câu đầu của chặng kế tiếp. */
  index: number
  /** Các câu cả hai đã trả lời (không tính câu bỏ qua) */
  answered: number[]
  /** Thời gian đã nói chuyện trong chặng này (ms) */
  spentMs: number
  /** Đã bấm "Nói thêm một lát" khi hết giờ ở chặng này */
  overtimeOk: boolean
}

export const SET_MS = 15 * 60_000
/** Số câu tối thiểu phải trả lời trong một chặng để được cộng điểm */
export const MIN_ANSWERED = 4

export const setOf = (index: number) => Math.floor(index / SET_SIZE)

export function createSession(a: string, b: string, mode: Mode, id: number): Session {
  return {
    id, mode, phase: 'play', index: 0, answered: [], spentMs: 0, overtimeOk: false,
    names: [a.trim() || 'Người thứ nhất', b.trim() || 'Người thứ hai'],
  }
}

/** Người đọc và trả lời trước đổi sau mỗi câu. Người đầu tiên là names[0]. */
export const firstSpeaker = (s: Session) => s.index % 2
export const isTimeUp = (s: Session) => s.mode !== 'free' && !s.overtimeOk && s.spentMs >= SET_MS
export const answeredInSet = (s: Session, set: number) => s.answered.filter((i) => setOf(i) === set).length

/** Kết thúc chặng đang chơi: sang giờ nghỉ, hoặc lời kết nếu là chặng cuối */
export function endSet(s: Session): Session {
  const next = setOf(s.index) + 1
  if (next >= SETS.length) return { ...s, phase: 'closing' }
  return { ...s, phase: 'break', index: next * SET_SIZE, spentMs: 0, overtimeOk: false }
}

/** Sang câu kế tiếp. answered = false khi bỏ qua. */
export function advance(s: Session, answered: boolean): Session {
  const done = s.answered.filter((i) => i !== s.index)
  const t = { ...s, answered: answered ? [...done, s.index] : done }
  return (s.index + 1) % SET_SIZE === 0 ? endSet(t) : { ...t, index: s.index + 1 }
}

/** Lùi một câu, chỉ trong cùng một chặng */
export const canGoBack = (s: Session) => s.phase === 'play' && s.index % SET_SIZE !== 0
export const goBack = (s: Session): Session => (canGoBack(s) ? { ...s, index: s.index - 1 } : s)

// --- Lưu trên máy ---
const KEY = 'noi-chuyen.closeness'

export function parseSession(raw: string | null): Session | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Session | null
    const ok = s && Number.isInteger(s.index) && s.index >= 0 && s.index < QUESTIONS.length &&
      Array.isArray(s.names) && s.names.length === 2 && Array.isArray(s.answered) &&
      ['play', 'break', 'closing'].includes(s.phase) && ['timed', 'free', 'split'].includes(s.mode)
    return ok ? { ...s, spentMs: Number(s.spentMs) || 0 } : null
  } catch {
    return null
  }
}

export function loadSession(): Session | null {
  try {
    return parseSession(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function saveSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s))
    else localStorage.removeItem(KEY)
  } catch {
    // Chế độ riêng tư hoặc hết chỗ: vẫn chơi được, chỉ không chơi tiếp được lần sau
  }
}
