// Ba trò dạng "cùng trả lời một lúc": Ai dễ... nhất, Bạn chọn bên nào, Đồng điệu.
// Cả nhóm trả lời cùng lúc sau khi đếm 3-2-1, nên không ai bị dồn vào thế phải nói trước.
import { useCallback, useState } from 'react'
import { XP, award } from '@/core/progress'
import { MOST_LIKELY, SYNC_PROMPTS, WOULD_RATHER } from './data'
import { Countdown, GameHeader } from './shared'
import { useDeck } from './deck'

type Kind = 'mostLikely' | 'wouldRather' | 'sync'

const CONFIG: Record<Kind, { title: string; rules: string[]; go: string; after: string[]; color: string }> = {
  mostLikely: {
    title: 'Ai dễ… nhất?',
    color: 'lv2',
    rules: [
      'Đọc to câu hỏi.',
      'Bấm đếm 3-2-1. Đến "Chỉ tay!", tất cả cùng chỉ vào một người.',
      'Người được chỉ nhiều nhất kể: có đúng vậy không? Có chuyện gì liên quan không?',
    ],
    go: 'Chỉ tay! 👉',
    after: [
      'Người được chỉ nhiều nhất: kể một chuyện chứng minh (hoặc cãi lại!).',
      'Hỏi người chỉ: "Sao bạn nghĩ vậy?"',
      'Có ai tự chỉ vào mình không? Kể đi!',
    ],
  },
  wouldRather: {
    title: 'Bạn chọn bên nào?',
    color: 'lv3',
    rules: [
      'Đọc to hai lựa chọn.',
      'Bấm đếm 3-2-1. Đến "Chọn!", ai chọn bên trái giơ tay trái, bên phải giơ tay phải.',
      'Mỗi bên cử một người nói lý do. Ai đổi ý thì được đổi!',
    ],
    go: 'Chọn! ✋',
    after: [
      'Mỗi bên một người nói lý do.',
      'Bên ít người hơn được nói trước.',
      'Có ai muốn đổi phe sau khi nghe không?',
    ],
  },
  sync: {
    title: 'Đồng điệu',
    color: '',
    rules: [
      'Đọc to chủ đề. Mỗi người nghĩ thầm một đáp án, không nói ra.',
      'Bấm đếm 3-2-1. Đến "Nói!", tất cả cùng nói to đáp án.',
      'Ai trùng nhau thì đập tay 🙌. Cả nhóm trùng hết là thắng lớn!',
    ],
    go: 'Nói! 🗣️',
    after: [
      'Ai trùng nhau thì đập tay 🙌',
      'Đáp án lạ nhất là của ai? Vì sao lại nghĩ ra nó?',
      'Có hai người trùng nhau không? Hai bạn hợp nhau thật đấy!',
    ],
  },
}

export default function PromptGame({ kind, onExit }: { kind: Kind; onExit: () => void }) {
  const cfg = CONFIG[kind]
  const items: (string | [string, string])[] =
    kind === 'mostLikely' ? MOST_LIKELY : kind === 'sync' ? SYNC_PROMPTS : WOULD_RATHER
  const deck = useDeck(items)
  const [phase, setPhase] = useState<'ready' | 'count' | 'talk'>('ready')
  const [round, setRound] = useState(0)

  const onCounted = useCallback(() => setPhase('talk'), [])

  function next() {
    award('groupCard', XP.groupCard, 'Một vòng chơi nhóm')
    setRound((r) => r + 1)
    deck.next()
    setPhase('ready')
  }

  const item = deck.current

  return (
    <section>
      <GameHeader title={cfg.title} onExit={onExit} rules={cfg.rules} />

      <article className={`deal ${cfg.color}`} key={round}>
        {typeof item === 'string' ? (
          <>
            {kind === 'sync' && <p className="who">Cùng nói một…</p>}
            <p className="deal-text">{item}</p>
          </>
        ) : (
          <div className="versus">
            <div className="side">{item[0]}</div>
            <div className="vs">hay</div>
            <div className="side">{item[1]}</div>
          </div>
        )}
      </article>

      {phase === 'ready' && (
        <div className="inline actions">
          <button className="chip" onClick={() => { deck.next(); setRound((r) => r + 1) }}>Đổi câu</button>
          <button className="grow" onClick={() => setPhase('count')}>Đếm 3-2-1</button>
        </div>
      )}
      {phase === 'count' && <Countdown label={cfg.go} onDone={onCounted} />}
      {phase === 'talk' && (
        <>
          <div className="card focus">
            <p>💬 {cfg.after[round % cfg.after.length]}</p>
          </div>
          <button className="big" onClick={next}>Câu tiếp theo</button>
        </>
      )}
    </section>
  )
}
