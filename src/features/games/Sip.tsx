// Một ngụm: rút thẻ, làm theo thẻ, ai thua uống một ngụm (uống gì cũng được).
// Không thích câu nào thì đổi câu, không bị phạt, và app không đếm ai uống bao nhiêu.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { XP, award } from '@/core/progress'
import { useWakeLock } from '@/shared/useWakeLock'
import { GameHeader } from './shared'
import { buildDeck, createGame, current, fill, next, played, reelTexts, sipLine, type SipGame, type SipLength, type SipLevel } from './sipRules'
import type { SipCard, SipKind } from './sipCards'

const ADULT_KEY = 'noi-chuyen.sip-adult'
const MIN_PLAYERS = 3
const XP_AFTER = 10 // chơi từ 10 thẻ mới tính là một buổi

const REEL_COUNT = 22
const REEL_MS = 1500
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const RULES = [
  'Đặt điện thoại giữa bàn, lần lượt rút thẻ và làm theo. Thua thì uống 1 ngụm.',
  '"Uống" là uống gì cũng được: nước lọc, trà, nước ngọt đều tính.',
  'Không thích câu nào thì bấm "Đổi câu", không cần giải thích và không bị phạt.',
  'Thẻ "Chọn một người": không chọn lại người vừa bị chọn. Người được chọn có quyền từ chối.',
  'Luật tạm có hiệu lực trong 5 thẻ tiếp theo.',
  'Chỉ dành cho người từ 18 tuổi. Đã uống cồn thì không lái xe.',
]

const LEVELS: { id: SipLevel; name: string; hint: string }[] = [
  { id: 'mild', name: 'Nhẹ', hint: 'Hợp với đồng nghiệp, người mới quen.' },
  { id: 'fun', name: 'Vui 🌶️', hint: 'Thêm câu riêng tư hơn, cho bạn bè thân.' },
]
const LENGTHS: SipLength[] = [20, 40]

const LOOK: Record<SipKind, { label: string; color: string }> = {
  table: { label: 'Cả bàn', color: '' },
  most: { label: 'Cả bàn', color: '' },
  rather: { label: 'Cả bàn', color: '' },
  dare: { label: 'Thử thách', color: 'lv2' },
  duel: { label: 'Đối đầu', color: 'lv3' },
  rule: { label: 'Luật tạm · 5 thẻ', color: 'secret' },
  rest: { label: 'Giải lao', color: 'rest' },
}

function isAdultConfirmed() {
  try {
    return localStorage.getItem(ADULT_KEY) === '1'
  } catch {
    return false
  }
}

export default function Sip({ names, onExit }: { names: string[]; onExit: () => void }) {
  const [adult, setAdult] = useState(isAdultConfirmed)
  const [level, setLevel] = useState<SipLevel>('mild')
  const [length, setLength] = useState<SipLength>(20)
  const [game, setGame] = useState<SipGame | null>(null)
  const [ended, setEnded] = useState(false)
  const [reel, setReel] = useState<string[] | null>(null) // đang quay thẻ thì có danh sách câu lướt qua
  const seen = useRef(new Set<string>())

  const card = game && !ended ? current(game) : undefined
  useWakeLock(!!card)

  // Đổi màn hoặc sang thẻ mới thì về đầu trang: thẻ dài phải cuộn mới bấm được nút
  const screen = !adult ? 'gate' : !game ? 'setup' : card ? 'play' : 'end'
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen, game?.index])

  function confirmAdult() {
    try {
      localStorage.setItem(ADULT_KEY, '1')
    } catch {
      // Không lưu được thì lần sau hỏi lại
    }
    setAdult(true)
  }

  /** Hiện thẻ mới bằng hiệu ứng quay. Thẻ nghỉ và máy tắt chuyển động thì hiện luôn. */
  function show(g: SipGame) {
    setGame(g)
    setReel(current(g)?.kind === 'rest' || reduceMotion() ? null : reelTexts(g, level, REEL_COUNT))
  }

  const landed = useCallback(() => {
    setReel(null)
    navigator.vibrate?.(30)
  }, [])

  function start() {
    const deck = buildDeck(length, level, seen.current)
    for (const c of deck) seen.current.add(c.text)
    setEnded(false)
    show(createGame(names, deck))
  }

  function finish(g: SipGame) {
    setGame(g)
    setReel(null)
    setEnded(true)
    if (played(g) >= XP_AFTER) award('groupSession', XP.groupSession, 'Xong một buổi chơi nhóm')
  }

  function change() {
    if (!game || reel) return
    const g = next(game)
    if (current(g)) show(g)
    else finish(g)
  }

  if (screen === 'gate') {
    return (
      <section>
        <GameHeader title="Một ngụm" onExit={onExit} rules={RULES} />
        <div className="card focus">
          <b>Trò này dành cho người từ 18 tuổi</b>
          <p>Uống gì cũng được, kể cả nước lọc. Không ai phải uống nếu không muốn, và đừng ép nhau.</p>
          <p>Đã uống cồn thì không lái xe.</p>
        </div>
        <button className="big" onClick={confirmAdult}>Cả bàn đều đủ 18 tuổi</button>
        <button className="link end" onClick={onExit}>Chọn trò khác</button>
      </section>
    )
  }

  if (screen === 'setup' || !game) {
    const enough = names.length >= MIN_PLAYERS
    return (
      <section>
        <GameHeader title="Một ngụm" onExit={onExit} rules={RULES} />
        <p className="muted">Rút thẻ, làm theo thẻ, ai thua uống một ngụm. Uống gì cũng được.</p>

        <h3>Mức nào?</h3>
        {LEVELS.map((l) => (
          <button key={l.id} aria-pressed={l.id === level} className={l.id === level ? 'row level on' : 'row level'} onClick={() => setLevel(l.id)}>
            <b>{l.name}</b>
            <span className="muted">{l.hint}</span>
          </button>
        ))}

        <h3>Chơi bao lâu?</h3>
        <div className="sip-lengths">
          {LENGTHS.map((n) => (
            <button key={n} aria-pressed={n === length} className={n === length ? 'row level on' : 'row level'} onClick={() => setLength(n)}>
              <b>{n} thẻ</b>
              <span className="muted">Khoảng {n} phút</span>
            </button>
          ))}
        </div>

        {!enough && <p className="muted">Cần ít nhất {MIN_PLAYERS} người có tên. Quay lại sảnh để thêm tên nhé.</p>}
        <button className="big" disabled={!enough} onClick={start}>Bắt đầu</button>
      </section>
    )
  }

  if (!card) {
    return (
      <section>
        <GameHeader title="Một ngụm" onExit={onExit} rules={RULES} />
        <article className="deal rest">
          <p className="deal-text">Hết ván rồi! 🎉</p>
          <p className="hint">Mỗi người uống một cốc nước lọc nhé. Đã uống cồn thì gọi xe về, đừng tự lái.</p>
        </article>
        <button className="big" onClick={start}>Chơi ván nữa</button>
        <button className="link end" onClick={() => setGame(null)}>Đổi mức hoặc độ dài</button>
      </section>
    )
  }

  const look = LOOK[card.kind]
  const turn = card.kind === 'dare' || card.kind === 'duel' ? ` · Lượt của ${names[game.a]}` : ''
  const isRest = card.kind === 'rest'

  return (
    <section>
      <GameHeader title="Một ngụm" onExit={onExit} rules={RULES} />
      <p className="muted sip-count">Thẻ {played(game)}/{game.deck.filter((c) => c.kind !== 'rest').length}</p>

      {game.rule && !isRest && (
        <p className="sip-rule">📌 <span>{game.rule.text}</span> <b>còn {game.rule.left} thẻ</b></p>
      )}

      {reel ? <Reel key={game.index} texts={reel} onDone={landed} /> : (
        <article className={`deal sip ${look.color}`} key={game.index} aria-live="polite">
          <p className="who">{card.spicy && '🌶️ '}{look.label}{turn}</p>
          {card.sides ? (
            <div className="versus">
              <div className="side">{card.sides[0]}</div>
              <div className="vs">hay</div>
              <div className="side">{card.sides[1]}</div>
            </div>
          ) : (
            <p className="deal-text">{fill(card.text, game)}</p>
          )}
          <SipLine card={card} game={game} />
          {card.seconds && <Timer seconds={card.seconds} up={card.stopwatch} />}
        </article>
      )}

      <button className="big sip-change" aria-disabled={!!reel} onClick={change}>
        {isRest ? 'Chơi tiếp' : reel ? '🎲 Đang quay…' : '🎲 Đổi câu'}
      </button>
      <button className="link end" onClick={() => finish(game)}>Kết thúc sớm</button>
    </section>
  )
}

/** Quay thẻ: các câu chạy dọc như máy quay số, chậm dần rồi dừng ở câu được chọn. Chạm vào thẻ để xem luôn. */
function Reel({ texts, onDone }: { texts: string[]; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, REEL_MS + 150)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="deal sip sip-reel" aria-hidden="true" onClick={onDone}>
      <div className="sip-window">
        <div className="sip-strip" style={{ '--steps': texts.length - 1, animationDuration: `${REEL_MS}ms` } as CSSProperties}>
          {texts.map((t, i) => <div className="sip-cell" key={i}><span>{t}</span></div>)}
        </div>
      </div>
    </div>
  )
}

function SipLine({ card, game }: { card: SipCard; game: SipGame }) {
  const line = fill(sipLine(card), game)
  return line ? <p className="hint">{line}</p> : null
}

/** Đếm ngược rồi báo hết giờ. `up`: đếm lên để cả bàn phân xử, bấm lại để dừng. */
function Timer({ seconds, up }: { seconds: number; up?: boolean }) {
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const running = startedAt !== null

  useEffect(() => {
    if (startedAt === null) return
    // Tính theo giờ thật nên không lệch khi máy chậm
    const t = setInterval(() => {
      const s = Math.min(seconds, Math.floor((Date.now() - startedAt) / 1000))
      setElapsed(s)
      if (s < seconds) return
      setStartedAt(null)
      navigator.vibrate?.([80, 60, 80])
    }, 100)
    return () => clearInterval(t)
  }, [startedAt, seconds])

  function toggle() {
    if (running) return setStartedAt(null)
    setElapsed(0)
    setStartedAt(Date.now())
  }

  const over = !running && elapsed > 0
  const label = running
    ? `${up ? elapsed : seconds - elapsed} giây`
    : up ? (over ? `Dừng ở ${elapsed} giây · Bấm lại` : '⏱ Bấm giờ')
      : over ? (elapsed >= seconds ? 'Hết giờ! · Bấm lại' : 'Đã dừng · Bấm lại')
        : `⏱ Bấm giờ ${seconds} giây`
  return <button className={running ? 'sip-timer on' : 'sip-timer'} onClick={toggle}>{label}</button>
}
