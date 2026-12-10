// Thẻ trò chuyện: rút thẻ câu hỏi theo 3 mức, lần lượt từng người trả lời.
import { useState } from 'react'
import { XP, award } from '@/core/progress'
import { GameHeader } from './shared'
import Hint from '@/shared/ui/Hint'
import { shuffle } from './deck'
import { GROUP_DECK, LEVEL_HINT, LEVEL_LABEL, LISTENER_TIPS, type GroupCard, type Level } from './groupDeck'

const NUDGE_AFTER = 5 // số thẻ ở một mức trước khi gợi ý đi sâu hơn

const RULES = [
  'Mỗi lượt rút một thẻ. Thẻ ghi tên ai thì người đó trả lời, thẻ "Cả nhóm" thì mọi người cùng trả lời.',
  'Ai cũng được bỏ qua thẻ mà không cần giải thích.',
  'Nghe hết câu trả lời, hỏi thêm một câu rồi mới rút thẻ mới.',
]

export default function TalkCards({ names, onExit }: { names: string[]; onExit: () => void }) {
  const [level, setLevel] = useState<Level>(1)
  const [playing, setPlaying] = useState(false)

  // Hàng đợi thẻ đã xáo cho từng mức, để không lặp lại thẻ cho đến khi hết
  const [queue, setQueue] = useState<GroupCard[]>([])
  const [card, setCard] = useState<GroupCard | null>(null)
  const [turn, setTurn] = useState(0)
  const [atLevel, setAtLevel] = useState(0)
  const [total, setTotal] = useState(0)
  const [tip, setTip] = useState(0)

  function draw(lv: Level, q: GroupCard[]) {
    let rest = q.filter((c) => c.level === lv)
    if (rest.length === 0) rest = shuffle(GROUP_DECK.filter((c) => c.level === lv))
    const [next, ...remaining] = rest
    setCard(next)
    setQueue(remaining)
    setTip((t) => (t + 1) % LISTENER_TIPS.length)
  }

  function start() {
    setPlaying(true)
    setTurn(names.length ? Math.floor(Math.random() * names.length) : 0)
    setAtLevel(0)
    setTotal(0)
    draw(level, [])
  }

  // Xong thẻ: chuyển lượt sang người kế tiếp
  function done() {
    award('groupCard', XP.groupCard, 'Một thẻ nhóm')
    if (card?.who === 'one' && names.length) setTurn((t) => (t + 1) % names.length)
    setAtLevel((n) => n + 1)
    setTotal((n) => n + 1)
    draw(level, queue)
  }

  // Bỏ qua: cùng người, đổi thẻ khác. Không cần giải thích.
  function skip() {
    draw(level, queue)
  }

  function changeLevel(lv: Level) {
    setLevel(lv)
    setAtLevel(0)
    draw(lv, [])
  }

  if (!playing) {
    return (
      <section>
        <GameHeader title="Thẻ trò chuyện" onExit={onExit} rules={RULES} />
        <p className="muted">Đặt điện thoại giữa bàn. Không ai phải tự nghĩ xem nên nói gì.</p>

        <h3>Bắt đầu ở mức nào?</h3>
        {([1, 2, 3] as Level[]).map((lv) => (
          <button
            key={lv}
            className={lv === level ? 'row level on' : 'row level'}
            onClick={() => setLevel(lv)}
          >
            <b>{LEVEL_LABEL[lv]}</b>
            <span className="muted">{LEVEL_HINT[lv]}</span>
          </button>
        ))}

        <div className="card focus">
          <b>Luật chung</b>
          <p>Ai cũng được bỏ qua thẻ mà không cần giải thích.</p>
          <p>Nghe hết câu trả lời, hỏi thêm một câu rồi mới rút thẻ mới.</p>
          <p>Chuyện kể trong nhóm thì để lại trong nhóm.</p>
        </div>

        <button className="big" onClick={start}>Bắt đầu</button>
      </section>
    )
  }

  const who = card?.who === 'all' ? 'Cả nhóm' : names.length ? `Đến lượt ${names[turn]}` : 'Một người trả lời'

  return (
    <section>
      <GameHeader title="Thẻ trò chuyện" onExit={onExit} rules={RULES} />
      <div className="tags">
        {([1, 2, 3] as Level[]).map((lv) => (
          <button key={lv} className={lv === level ? 'chip on' : 'chip'} onClick={() => changeLevel(lv)}>
            {LEVEL_LABEL[lv]}
          </button>
        ))}
      </div>

      {card && (
        <article className={`deal lv${level}`} key={`${card.text}-${total}`}>
          <p className="who">{who}</p>
          <p className="deal-text">{card.text}</p>
          <Hint light hint={{ answer: card.example }} />
        </article>
      )}

      <p className="muted">{LISTENER_TIPS[tip]}</p>

      <div className="inline actions">
        <button className="chip" onClick={skip}>Bỏ qua thẻ này</button>
        <button className="grow" onClick={done}>Xong, thẻ tiếp</button>
      </div>

      {atLevel >= NUDGE_AFTER && level < 3 && (
        <div className="card focus">
          <p>Mọi người có vẻ đã thoải mái hơn. Thử sang mức "{LEVEL_LABEL[(level + 1) as Level]}"?</p>
          <button onClick={() => changeLevel((level + 1) as Level)}>Đi sâu hơn</button>
        </div>
      )}

      <button
        className="link end"
        onClick={() => {
          if (total >= 5) award('groupSession', XP.groupSession, `Xong buổi chơi ${total} thẻ`)
          setPlaying(false)
        }}
      >
        Kết thúc ({total} thẻ đã chơi)
      </button>
    </section>
  )
}
