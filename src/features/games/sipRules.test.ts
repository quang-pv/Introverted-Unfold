import { describe, expect, it } from 'vitest'
import { RULE_CARDS, buildDeck, createGame, cardText, current, fill, isPersonal, next, played, reelTexts, type SipGame, type SipLevel } from './sipRules'
import { REST_CARDS, SIP_CARDS, type SipCard } from './sipCards'

const NAMES = ['An', 'Bình', 'Chi']
const LEVELS: SipLevel[] = ['mild', 'fun']
const card = (kind: SipCard['kind'], text: string): SipCard => ({ kind, text })

describe('Một ngụm', () => {
  it('có đủ 70 thẻ, không trùng, không thẻ nào bắt uống quá 2 ngụm', () => {
    const count = (k: string) => SIP_CARDS.filter((c) => c.kind === k).length
    expect([count('table'), count('dare'), count('duel'), count('rule')]).toEqual([25, 20, 15, 10])
    expect(new Set(SIP_CARDS.map((c) => c.text)).size).toBe(70)
    for (const c of SIP_CARDS) expect(`${c.text} ${c.sip ?? ''}`).not.toMatch(/([3-9]|\d\d) ngụm|cạn ly/i)
  })

  it('thẻ đối đầu để người chơi tự chọn đối thủ', () => {
    const duels = SIP_CARDS.filter((c) => c.kind === 'duel')
    expect(duels.every((c) => c.text.startsWith('Chọn một người') && !/\{[AB]\}/.test(c.text))).toBe(true)
  })

  it('chia đủ số thẻ, không lặp, mức Nhẹ không có thẻ 🌶️', () => {
    for (let i = 0; i < 50; i++) {
      for (const length of [20, 40] as const) {
        for (const level of LEVELS) {
          const deck = buildDeck(length, level)
          const play = deck.filter((c) => c.kind !== 'rest')
          expect(deck.every(Boolean)).toBe(true)
          expect(play).toHaveLength(length)
          expect(new Set(deck.map((c) => c.text)).size).toBe(deck.length)
          expect(play.some((c) => c.spicy)).toBe(level === 'fun')
          // Cứ 10 thẻ chơi có một thẻ nghỉ
          expect(deck.flatMap((c, j) => (c.kind === 'rest' ? [j] : []))).toEqual(length === 20 ? [10] : [10, 21, 32])
        }
      }
    }
    expect(REST_CARDS).toHaveLength(4)
  })

  it('không bao giờ có hai luật tạm cùng lúc, và luật nào cũng đủ 5 thẻ', () => {
    for (let i = 0; i < 50; i++) {
      let g = createGame(NAMES, buildDeck(40, 'fun'))
      let active = 0
      while (current(g)) {
        if (current(g)!.kind === 'rule') expect(g.rule).toBeNull()
        else if (g.rule && current(g)!.kind !== 'rest') active++
        g = next(g)
      }
      expect(active).toBe(4 * RULE_CARDS)
    }
  })

  it('ván sau ưu tiên thẻ chưa gặp', () => {
    const first = new Set(buildDeck(20, 'mild').map((c) => c.text))
    const second = buildDeck(20, 'mild', first).filter((c) => c.kind !== 'rest')
    expect(second.some((c) => first.has(c.text))).toBe(false)
  })

  it('xoay lượt theo thẻ cá nhân; thẻ cả bàn không làm mất lượt', () => {
    const deck = [card('table', 'x'), card('duel', 'Chọn một người'), card('dare', '{A} hát'), card('dare', '{A} múa')]
    let g = createGame(NAMES, deck, 0)
    g = next(g)
    expect(g.a).toBe(0)
    g = next(g)
    expect(fill(current(g)!.text, g)).toBe('Bình hát')
    g = next(g)
    expect(fill(current(g)!.text, g)).toBe('Chi múa')
  })

  it('hiệu ứng quay dừng đúng thẻ hiện tại, mức Nhẹ không lướt qua câu 🌶️', () => {
    const spicy = SIP_CARDS.filter((c) => c.spicy).map((c) => c.text)
    for (let i = 0; i < 50; i++) {
      const g = createGame(['x', 'y', 'z'], buildDeck(20, 'mild'))
      const texts = reelTexts(g, 'mild', 12)
      expect(texts).toHaveLength(12)
      expect(texts.at(-1)).toBe(fill(current(g)!.text, g))
      expect(texts.join('')).not.toMatch(/\{[AB]\}/)
      for (const s of spicy) expect(texts).not.toContain(s.replaceAll('{A}', 'x'))
    }
  })

  it('người thứ hai luôn khác người đến lượt và được gọi đều', () => {
    let g: SipGame = createGame(NAMES, Array.from({ length: 30 }, (_, i) => card('dare', `{A} và {B} ${i}`)), 0)
    while (current(g)) {
      expect(g.b).not.toBe(g.a)
      g = next(g)
    }
    expect(Math.max(...g.called) - Math.min(...g.called)).toBeLessThanOrEqual(2)
  })

  it('luật tạm giữ tên lúc đặt luật; thẻ nghỉ không tính', () => {
    const deck = [card('rule', '{A} là chủ trò'), card('rest', 'nghỉ'), card('table', 'x')]
    const g = next(createGame(NAMES, deck, 1))
    expect(g.rule).toEqual({ text: 'Bình là chủ trò', left: 5 })
    expect(g.a).toBe(2)
    expect(next(g).rule?.left).toBe(5)
    expect(next(next(g)).rule?.left).toBe(4)
    expect(played(next(g))).toBe(2)
  })

  it('chơi không nhập tên: câu nào cũng đọc được, đi hết ván, không lỗi tên', () => {
    for (const names of [[], ['An']]) {
      let g = createGame(names, buildDeck(40, 'fun'))
      while (current(g)) {
        const all = [cardText(current(g)!, g), fill(current(g)!.sip ?? '', g), g.rule?.text ?? '', ...reelTexts(g, 'fun', 30)]
        for (const t of all) expect(t).not.toMatch(/[{}]|undefined|NaN/)
        g = next(g)
      }
    }
    const g = createGame([], [])
    expect(fill('{A} khen {B}.', g)).toBe('Bạn khen người bên phải.')
    expect(fill('{B} không mua thì {A} uống 1 ngụm.', g)).toBe('Người bên phải không mua thì bạn uống 1 ngụm.')
    for (const c of SIP_CARDS.filter((x) => x.kind === 'rule')) expect(cardText(c, g)).not.toMatch(/bạn/i)
  })

  it('thẻ nào có {B} thì cũng có người đến lượt', () => {
    expect(SIP_CARDS.filter((c) => `${c.text}${c.sip}`.includes('{B}')).every((c) => isPersonal(c) && c.text.includes('{B}'))).toBe(true)
  })
})
