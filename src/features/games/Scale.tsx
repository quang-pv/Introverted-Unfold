// Thang đo: một người biết số bí mật 1-10 trên một thang, đưa ra một ví dụ, cả nhóm bàn để đoán số.
// Vui ở chỗ nghe mọi người hiểu cùng một thang khác nhau thế nào.
import { useState } from 'react'
import { XP, award } from '@/core/progress'
import { SCALES, SCALE_EXAMPLES } from './data'
import { GameHeader } from './shared'
import { pick } from './deck'

const RULES = [
  'Người giữ máy xem một thang đo (ví dụ Lạnh ↔ Nóng) và một số bí mật từ 1 đến 10.',
  'Người đó nói to một ví dụ nằm ở đúng vị trí ấy. Ví dụ số 8 trên thang Lạnh ↔ Nóng: "cốc trà gừng".',
  'Cả nhóm bàn với nhau và chọn một số. Trúng đúng được 3 điểm, lệch 1 được 2 điểm, lệch 2 được 1 điểm.',
  'Chuyền máy cho người tiếp theo. Cả nhóm cùng cộng điểm chung.',
]

const NUMS = Array.from({ length: 10 }, (_, i) => i + 1)

export default function Scale({ names, onExit }: { names: string[]; onExit: () => void }) {
  const [giver, setGiver] = useState(0)
  const [scale, setScale] = useState(() => pick(SCALES))
  const [secret, setSecret] = useState(() => 1 + Math.floor(Math.random() * 10))
  const [phase, setPhase] = useState<'pass' | 'secret' | 'guess' | 'reveal'>('pass')
  const [guess, setGuess] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [rounds, setRounds] = useState(0)

  const who = names.length ? names[giver % names.length] : 'Người giữ máy'
  const diff = guess === null ? 0 : Math.abs(guess - secret)
  const points = diff === 0 ? 3 : diff === 1 ? 2 : diff === 2 ? 1 : 0

  function nextRound() {
    setGiver((g) => g + 1)
    setScale(pick(SCALES))
    setSecret(1 + Math.floor(Math.random() * 10))
    setGuess(null)
    setPhase('pass')
  }

  function lockIn() {
    setScore((s) => s + points)
    setRounds((r) => r + 1)
    award('groupCard', XP.groupCard, 'Một vòng thang đo')
    setPhase('reveal')
  }

  return (
    <section>
      <GameHeader title="Thang đo" onExit={onExit} rules={RULES} />
      <p className="muted center">Điểm cả nhóm: <b>{score}</b> sau {rounds} vòng</p>

      {phase === 'pass' && (
        <>
          <article className="deal secret">
            <p className="who">Chuyền máy cho</p>
            <p className="deal-text big-name">{who}</p>
            <p className="hint">Chỉ người này được nhìn màn hình 🙈</p>
          </article>
          <button className="big" onClick={() => setPhase('secret')}>Xem số bí mật</button>
        </>
      )}

      {phase === 'secret' && (
        <>
          <article className="deal lv2">
            <p className="who">Số bí mật</p>
            <p className="deal-text secret-word">{secret}</p>
            <p className="hint">Nghĩ một ví dụ nằm ở vị trí số {secret} trên thang dưới đây, rồi nói to lên.</p>
          </article>
          <Bar scale={scale} mark={secret} />
          <div className="card example">
            <p>💡 <b>Ví dụ trên thang này</b></p>
            <p>{SCALE_EXAMPLES[scale[0]]}</p>
            <p className="muted">Có thể nói một món ăn, một đồ vật, một nơi chốn, một người nổi tiếng… Đừng nói con số!</p>
          </div>
          <button className="big" onClick={() => setPhase('guess')}>Ẩn số, cho cả nhóm đoán</button>
        </>
      )}

      {phase === 'guess' && (
        <>
          <div className="card">
            <p>🗣️ {who} vừa nói một ví dụ. Cả nhóm bàn xem nó nằm ở đâu trên thang:</p>
          </div>
          <div className="scale">
            <div className="scale-ends">
              <span>{scale[0]}</span>
              <span>{scale[1]}</span>
            </div>
            <div className="scale-track">
              {NUMS.map((n) => (
                <button
                  key={n}
                  className={`scale-cell pickable${n === guess ? ' guess' : ''}`}
                  onClick={() => setGuess(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <button className="big" disabled={guess === null} onClick={lockIn}>
            {guess === null ? 'Chọn một số' : `Chốt số ${guess}`}
          </button>
        </>
      )}

      {phase === 'reveal' && (
        <>
          <article className={`deal ${points >= 2 ? '' : points === 1 ? 'lv2' : 'lv3'}`}>
            <p className="deal-text">
              {points === 3 ? '🎯 Trúng phóc!' : points === 2 ? '🔥 Rất gần!' : points === 1 ? '👌 Cũng gần' : '🙈 Lệch xa rồi'}
            </p>
            <p className="hint">Số bí mật là {secret}, nhóm đoán {guess}. +{points} điểm</p>
          </article>
          <Bar scale={scale} mark={secret} guessMark={guess} />
          <p className="muted">💬 Hỏi {who}: sao bạn nghĩ ví dụ đó nằm ở số {secret}?</p>
          <button className="big" onClick={nextRound}>Vòng tiếp theo</button>
        </>
      )}
    </section>
  )
}

function Bar({ scale, mark, guessMark }: { scale: [string, string]; mark?: number; guessMark?: number | null }) {
  return (
    <div className="scale">
      <div className="scale-ends">
        <span>{scale[0]}</span>
        <span>{scale[1]}</span>
      </div>
      <div className="scale-track">
        {NUMS.map((n) => (
          <div key={n} className={`scale-cell${n === mark ? ' secret' : ''}${n === guessMark ? ' guess' : ''}`}>
            {n}
          </div>
        ))}
      </div>
    </div>
  )
}
