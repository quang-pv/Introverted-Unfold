// Luật chơi "Một ngụm": chia bài, gọi tên, đếm luật tạm. Không có giao diện để dễ kiểm thử.
// Không đếm ai uống bao nhiêu: trò này không xếp hạng người uống.
import { MOST_LIKELY, WOULD_RATHER } from './data'
import { shuffle } from './deck'
import { DEFAULT_SIP, REST_CARDS, SIP_CARDS, type SipCard, type SipKind } from './sipCards'

export type SipLevel = 'mild' | 'fun'
export type SipLength = 20 | 40

const BLOCK = 10 // mỗi chặng 10 thẻ chơi, giữa hai chặng có một thẻ nghỉ
export const RULE_CARDS = 5 // luật tạm có hiệu lực trong 5 thẻ tiếp theo

// Số thẻ mỗi loại trong một chặng đôi (20 thẻ)
const MIX: [SipKind, number][] = [['table', 6], ['dare', 5], ['duel', 4], ['rule', 2], ['most', 2], ['rather', 1]]

const ALL: SipCard[] = [
  ...SIP_CARDS,
  ...MOST_LIKELY.map((text): SipCard => ({ kind: 'most', text })),
  ...WOULD_RATHER.map(([a, b]): SipCard => ({ kind: 'rather', text: `${a} / ${b}`, sides: [a, b] })),
]

/** Các câu lướt qua khi quay thẻ: đúng mức đang chơi, gắn tên ngẫu nhiên, dừng ở thẻ hiện tại */
export function reelTexts(g: SipGame, level: SipLevel, count: number): string[] {
  const card = current(g)
  if (!card) return []
  const pool = shuffle(ALL.filter((c) => c.text !== card.text && (level === 'fun' || !c.spicy))).slice(0, count - 1)
  const passing = pool.map((c) => {
    const [a, b] = shuffle(g.names.map((_, i) => i))
    return cardText(c, { ...g, a: a ?? 0, b: b ?? a ?? 0 })
  })
  return [...passing, cardText(card, g)]
}

/** Lấy n thẻ cùng loại: ưu tiên thẻ chưa gặp ở ván trước; mức Vui luôn có một phần thẻ 🌶️ */
function take(kind: SipKind, n: number, level: SipLevel, seen: ReadonlySet<string>): SipCard[] {
  const fresh = (cards: SipCard[]) => {
    const s = shuffle(cards)
    return [...s.filter((c) => !seen.has(c.text)), ...s.filter((c) => seen.has(c.text))]
  }
  const pool = ALL.filter((c) => c.kind === kind)
  const mild = fresh(pool.filter((c) => !c.spicy))
  const spicy = level === 'fun' ? fresh(pool.filter((c) => c.spicy)).slice(0, Math.ceil(n / 3)) : []
  return [...spicy, ...mild].slice(0, n)
}

export function buildDeck(length: SipLength, level: SipLevel, seen: ReadonlySet<string> = new Set()): SipCard[] {
  const rules: SipCard[] = []
  const others: SipCard[] = []
  for (const [kind, n] of MIX) (kind === 'rule' ? rules : others).push(...take(kind, (n * length) / 20, level, seen))
  const rest = shuffle(REST_CARDS)
  const queue = shuffle(others)
  const deck: SipCard[] = []
  // Mỗi chặng một luật tạm, nằm ở nửa đầu chặng: luật này hết hẳn rồi mới tới luật sau
  for (let i = 0; i < length / BLOCK; i++) {
    const block = queue.splice(0, BLOCK - 1)
    block.splice(1 + Math.floor(Math.random() * 4), 0, rules[i])
    if (i > 0) deck.push(rest[(i - 1) % rest.length])
    deck.push(...block)
  }
  return deck
}

export interface SipGame {
  /** Trống nếu chơi không nhập tên */
  names: string[]
  deck: SipCard[]
  index: number
  /** Người đến lượt ở thẻ hiện tại */
  a: number
  /** Người thứ hai được gọi tên ở thẻ hiện tại */
  b: number
  /** Số lần mỗi người đã được gọi làm {B}, để gọi đều */
  called: number[]
  rule: { text: string; left: number } | null
}

/** Thẻ có người đến lượt. Thẻ cả bàn thì không ai mất lượt. */
export const isPersonal = (c: SipCard) => c.kind === 'dare' || c.kind === 'duel' || c.text.includes('{A}')

/** Chỉ có một tên thì cũng không xoay lượt được, coi như chơi không tên */
export const hasNames = (g: SipGame) => g.names.length >= 2

/** Điền tên vào câu. Không có tên thì nói "bạn" và "người bên phải", viết hoa nếu đứng đầu câu. */
export const fill = (text: string, g: SipGame) =>
  text.replace(/\{([AB])\}/g, (_, k: string, at: number) => {
    if (hasNames(g)) return g.names[k === 'A' ? g.a : g.b]
    const word = k === 'A' ? 'bạn' : 'người bên phải'
    const startsSentence = at === 0 || /[.?!] $/.test(text.slice(0, at))
    return startsSentence ? word.charAt(0).toUpperCase() + word.slice(1) : word
  })

export const cardText = (c: SipCard, g: SipGame) => fill(hasNames(g) ? c.text : c.anon ?? c.text, g)

export const current = (g: SipGame): SipCard | undefined => g.deck[g.index]

export const sipLine = (c: SipCard) => c.sip ?? DEFAULT_SIP[c.kind]

/** Số thứ tự thẻ chơi, không tính thẻ nghỉ */
export const played = (g: SipGame) => g.deck.slice(0, g.index + 1).filter((c) => c.kind !== 'rest').length

// Chọn {B} là người được gọi ít nhất (trừ {A}), bằng nhau thì ngẫu nhiên
function callPartner(g: SipGame): SipGame {
  if (!current(g)?.text.includes('{B}') || !hasNames(g)) return g
  const others = shuffle(g.names.map((_, i) => i).filter((i) => i !== g.a))
  const b = others.reduce((best, i) => (g.called[i] < g.called[best] ? i : best))
  return { ...g, b, called: g.called.map((n, i) => (i === b ? n + 1 : n)) }
}

export function createGame(names: string[], deck: SipCard[], first = Math.floor(Math.random() * names.length)): SipGame {
  return callPartner({ names, deck, index: 0, a: first, b: first, called: names.map(() => 0), rule: null })
}

/** Sang thẻ sau */
export function next(g: SipGame): SipGame {
  const card = current(g)
  if (!card) return g
  let rule = g.rule
  if (card.kind === 'rule') rule = { text: cardText(card, g), left: RULE_CARDS }
  else if (card.kind !== 'rest' && rule) rule = rule.left > 1 ? { ...rule, left: rule.left - 1 } : null
  const a = hasNames(g) && isPersonal(card) ? (g.a + 1) % g.names.length : g.a
  return callPartner({ ...g, index: g.index + 1, a, rule })
}
