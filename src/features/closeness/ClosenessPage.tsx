// 36 câu hỏi: hai người, một điện thoại. Mở đầu → 3 chặng (nghỉ ở giữa) → lời kết.
// Nói rõ mục tiêu "hiểu nhau hơn" ngay từ đầu là có chủ ý: trong nghiên cứu gốc, người hướng nội
// chỉ thấy gần gũi bằng người hướng ngoại khi mục tiêu này được nói ra.
import { useEffect, useState } from 'react'
import { XP, award } from '@/core/progress'
import Hint from '@/shared/ui/Hint'
import Countdown from './Countdown'
import { LISTENER_TIPS, QUESTIONS, SETS, SET_SIZE } from './questions'
import {
  MIN_ANSWERED, SET_MS, advance, answeredInSet, canGoBack, createSession, endSet, firstSpeaker, goBack, isTimeUp,
  loadSession, saveSession, setOf, type Mode, type Session,
} from './session'
import { useWakeLock } from '@/shared/useWakeLock'
import './closeness.css'

const MODES: { id: Mode; icon: string; name: string; desc: string }[] = [
  { id: 'timed', icon: '⏱️', name: 'Một buổi 45 phút', desc: 'Mỗi chặng khoảng 15 phút, như trong nghiên cứu.' },
  { id: 'split', icon: '🗓️', name: 'Chia 3 buổi', desc: 'Mỗi buổi một chặng 15 phút, hẹn nhau lần sau.' },
  { id: 'free', icon: '🍵', name: 'Không tính giờ', desc: 'Cứ thong thả, xong câu nào hay câu đó.' },
]

const TICK_MS = 5000

export default function ClosenessPage() {
  const [session, setSession] = useState<Session | null>(loadSession)
  const [open, setOpen] = useState(false)

  useEffect(() => { saveSession(session) }, [session])

  // Mỗi bước là một màn hình mới: về đầu trang
  const step = open && session ? `${session.phase}:${session.index}` : 'intro'
  useEffect(() => { window.scrollTo({ top: 0 }) }, [step])

  // Chỉ tính giờ lúc đang hỏi. Khoá màn hình trong lúc nói chuyện vẫn được tính, thoát ra thì không.
  const ticking = open && session?.phase === 'play' && session.mode !== 'free'
  useEffect(() => {
    if (!ticking) return
    let last = Date.now()
    const t = setInterval(() => {
      const now = Date.now()
      const delta = now - last
      last = now
      setSession((s) => s && { ...s, spentMs: s.spentMs + delta })
    }, TICK_MS)
    return () => clearInterval(t)
  }, [ticking])

  useWakeLock(open)

  function move(next: Session) {
    // Vừa xong một chặng: cộng điểm nếu đã thật sự trả lời vài câu
    if (session?.phase === 'play' && next.phase !== 'play') {
      const set = setOf(session.index)
      if (answeredInSet(next, set) >= MIN_ANSWERED) {
        award('closenessSet', XP.closenessSet, `Xong chặng ${set + 1}`, `closeness:${next.id}:${set}`)
      }
    }
    setSession(next)
  }

  function finish() {
    if (session && SETS.every((_, i) => answeredInSet(session, i) >= MIN_ANSWERED)) {
      award('closenessDone', XP.closenessDone, 'Xong 36 câu hỏi', `closeness:${session.id}:done`)
    }
    setSession(null)
    setOpen(false)
  }

  if (!open || !session) {
    return (
      <Intro
        saved={session}
        onResume={() => setOpen(true)}
        onStart={(a, b, mode) => {
          setSession(createSession(a, b, mode, Date.now()))
          setOpen(true)
        }}
      />
    )
  }

  const pause = () => setOpen(false)
  if (session.phase === 'break') return <Break session={session} onGo={() => move({ ...session, phase: 'play' })} onPause={pause} />
  if (session.phase === 'closing') return <Closing session={session} onFinish={finish} />
  return <Play key={session.index} session={session} onMove={move} onPause={pause} />
}

function Intro({ saved, onResume, onStart }: {
  saved: Session | null
  onResume: () => void
  onStart: (a: string, b: string, mode: Mode) => void
}) {
  const [a, setA] = useState(saved?.names[0] ?? '')
  const [b, setB] = useState(saved?.names[1] ?? '')
  const [mode, setMode] = useState<Mode>(saved?.mode ?? 'timed')
  const [fresh, setFresh] = useState(!saved)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    // Safari không phát focusout khi ô nhập bị gỡ khỏi trang: tự rời ô, nếu không thanh dưới bị ẩn mãi (kb-open)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    onStart(a, b, mode)
  }

  if (saved && !fresh) {
    return (
      <section className="cl">
        <div className="card focus cl-resume">
          <b>{saved.names[0]} và {saved.names[1]}</b>
          <p>
            {saved.phase === 'closing'
              ? 'Hai bạn đã đi hết 3 chặng, chỉ còn lời kết.'
              : `Đang ở chặng ${setOf(saved.index) + 1}: ${SETS[setOf(saved.index)].name}, câu ${saved.index + 1}/36.`}
          </p>
          <button className="big" onClick={onResume}>Tiếp tục</button>
        </div>
        <button className="link cl-center" onClick={() => setFresh(true)}>Bắt đầu buổi mới</button>
      </section>
    )
  }

  return (
    <section className="cl">
      <p className="cl-lead">
        Mục tiêu của buổi này là <b>hiểu nhau hơn</b>. Hai người, một điện thoại, 36 câu hỏi từ nhẹ đến sâu.
      </p>

      <form onSubmit={submit}>
        <div className="cl-names">
          <label>
            <span>Người thứ nhất</span>
            <input value={a} maxLength={20} placeholder="Tên" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} onChange={(e) => setA(e.target.value)} />
          </label>
          <label>
            <span>Người thứ hai</span>
            <input value={b} maxLength={20} placeholder="Tên" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} onChange={(e) => setB(e.target.value)} />
          </label>
        </div>

        <div className="cl-modes" role="radiogroup" aria-label="Cách chơi">
          {MODES.map((m) => (
            <button type="button" role="radio" aria-checked={m.id === mode} key={m.id}
              className={m.id === mode ? 'cl-mode on' : 'cl-mode'} onClick={() => setMode(m.id)}>
              <span className="cl-mode-icon">{m.icon}</span>
              <span><b>{m.name}</b><span className="muted">{m.desc}</span></span>
            </button>
          ))}
        </div>

        <div className="card">
          <b>Cách chơi</b>
          <p>Người có tên trên thẻ đọc to câu hỏi và trả lời trước. Người kia trả lời cùng câu đó.</p>
          <p>Không cần trả lời hết. Ai cũng được bỏ qua câu mình không muốn, không cần giải thích.</p>
          <p>Chuyện kể ở đây thì để lại ở đây. App không ghi lại câu trả lời.</p>
        </div>

        <button className="big">Bắt đầu</button>
        {saved && <p className="muted cl-center">Bắt đầu buổi mới sẽ thay buổi đang chơi dở.</p>}
      </form>

      <details className="cl-about">
        <summary>36 câu hỏi từ đâu ra?</summary>
        <p>
          Dựa trên nghiên cứu của Arthur Aron và cộng sự (1997). Những cặp lần lượt chia sẻ điều ngày càng riêng tư
          thấy gần nhau hơn những cặp chỉ nói chuyện phiếm.
        </p>
        <p>
          Bộ câu hỏi ở đây được viết lại bằng tiếng Việt và đổi vài câu. Nó giúp hai người gần nhau hơn,
          nhưng không hứa sẽ làm ai yêu ai.
        </p>
      </details>
    </section>
  )
}

function Play({ session, onMove, onPause }: { session: Session; onMove: (s: Session) => void; onPause: () => void }) {
  const set = setOf(session.index)
  const q = QUESTIONS[session.index]
  const first = firstSpeaker(session)
  const order = [session.names[first], session.names[1 - first]]
  const minutesLeft = Math.ceil((SET_MS - session.spentMs) / 60_000)
  const inSet = (session.index % SET_SIZE) + 1
  // Hết giờ giữa chừng thì không chen ngang người đang kể: lời nhắc chỉ hiện khi sang câu mới (Play được tạo lại theo câu)
  const [askAtStart] = useState(() => isTimeUp(session))

  return (
    <section className={`cl cl-set${set + 1}`}>
      <div className="cl-head">
        <button className="link" onClick={onPause}>← Tạm dừng</button>
        {session.mode !== 'free' && <span className="muted">{minutesLeft > 0 ? `Còn ${minutesLeft} phút` : 'Đã quá 15 phút'}</span>}
      </div>
      <div className="cl-progress">
        <span><b>Chặng {set + 1}</b> · {SETS[set].name}</span>
        <span>{inSet}/{SET_SIZE}</span>
      </div>
      <div className="cl-bar" role="progressbar" aria-label="Tiến độ chặng" aria-valuemin={0} aria-valuemax={SET_SIZE} aria-valuenow={inSet}>
        <span style={{ width: `${(inSet / SET_SIZE) * 100}%` }} />
      </div>

      {askAtStart && isTimeUp(session) && (
        <div className="card focus cl-timeup">
          <p>Đã 15 phút rồi. Chưa hết câu cũng không sao.</p>
          <div className="cl-actions">
            <button className="chip" onClick={() => onMove({ ...session, overtimeOk: true })}>Nói thêm</button>
            <button onClick={() => onMove(endSet(session))}>{set < SETS.length - 1 ? 'Xong chặng này' : 'Sang lời kết'}</button>
          </div>
        </div>
      )}

      <article className="cl-card">
        <p className="cl-who">{order[0]} đọc và trả lời trước</p>
        <p className="cl-text">{q.text}</p>
        <Hint light hint={{ answer: q.example }} />
      </article>

      {q.minutes && <Countdown minutes={q.minutes} people={order} />}
      {q.careful
        ? <p className="cl-tip careful">💛 Câu này có thể chạm tới chuyện buồn. Bỏ qua cũng được, không cần giải thích.</p>
        : <p className="cl-tip">{LISTENER_TIPS[session.index % LISTENER_TIPS.length]}</p>}

      <div className="cl-actions">
        <button className="chip" onClick={() => onMove(advance(session, false))}>Bỏ qua</button>
        <button onClick={() => onMove(advance(session, true))}>Cả hai đã trả lời</button>
      </div>
      {canGoBack(session) && <button className="link cl-center" onClick={() => onMove(goBack(session))}>← Câu trước</button>}
    </section>
  )
}

function Break({ session, onGo, onPause }: { session: Session; onGo: () => void; onPause: () => void }) {
  const next = setOf(session.index)
  const split = session.mode === 'split'
  return (
    <section className={`cl cl-set${next + 1} cl-break`}>
      <p className="cl-big-icon">{SETS[next].icon}</p>
      <h2>Xong chặng {next}!</h2>
      <p>
        {split
          ? 'Hẹn nhau buổi sau nhé. App sẽ nhớ chỗ hai bạn đang dừng.'
          : 'Nghỉ một chút, uống ngụm nước. Hai bạn thấy thế nào?'}
      </p>
      <div className="card">
        <b>Tiếp theo: {SETS[next].name}</b>
        <p>{SETS[next].hint}</p>
        <p className="muted">Chỉ đi tiếp khi cả hai đều muốn. Dừng ở đây cũng là một buổi trọn vẹn.</p>
      </div>
      <button className="big" onClick={split ? onPause : onGo}>{split ? 'Hẹn buổi sau' : 'Cả hai muốn đi tiếp'}</button>
      <button className="link cl-center" onClick={split ? onGo : onPause}>{split ? 'Chơi luôn chặng này' : 'Để lần sau'}</button>
    </section>
  )
}

function Closing({ session, onFinish }: { session: Session; onFinish: () => void }) {
  const [gaze, setGaze] = useState(false)
  return (
    <section className="cl cl-set3 cl-break">
      <p className="cl-big-icon">💞</p>
      <h2>Hai bạn đã đi hết 3 chặng</h2>
      <p>{session.names[0]} và {session.names[1]}, trước khi kết thúc, mỗi người nói với người kia <b>một điều mình quý</b> sau buổi hôm nay.</p>

      <div className="card">
        <b>Thêm nếu muốn: nhìn vào mắt nhau 4 phút</b>
        <p className="muted">Không nói gì, chỉ nhìn nhau. Phần này được nhiều người làm theo sau này, không nằm trong quy trình của nghiên cứu năm 1997.</p>
        {gaze
          ? <Countdown minutes={4} people={['cả hai']} />
          : <button className="chip" onClick={() => setGaze(true)}>Mở đồng hồ 4 phút</button>}
      </div>

      <button className="big" onClick={onFinish}>Kết thúc buổi này</button>
    </section>
  )
}
