import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { XP, award } from '../progress'
import Hint from '../Hint'
import { QUESTION_HINTS } from '../questionHints'
import { FOLLOW_UP_STARTERS, SITUATIONS } from '../seed'

export default function Questions() {
  const [situation, setSituation] = useState<string>('colleague')
  const [text, setText] = useState('')
  const [careful, setCareful] = useState(false)

  const items = useLiveQuery(
    () => db.questions.where('situation').equals(situation).toArray(),
    [situation],
  )

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    await db.questions.add({
      text: text.trim(),
      situation,
      sensitivity: careful ? 'careful' : 'safe',
      custom: true,
    })
    award('customQuestion', XP.customQuestion, 'Câu hỏi của riêng bạn')
    setText('')
  }

  async function rate(id: number, rating: 'good' | 'awkward' | undefined) {
    await db.questions.update(id, { rating })
  }

  return (
    <section>
      <h2>Thư viện câu hỏi</h2>
      <div className="tags">
        {Object.entries(SITUATIONS).map(([key, label]) => (
          <button
            key={key}
            className={key === situation ? 'chip on' : 'chip'}
            onClick={() => setSituation(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="list">
        {items?.map((q) => (
          <li key={q.id} className="q">
            <div className="q-text">
              <span>{q.sensitivity === 'safe' ? '🟢' : '🟡'} {q.text}</span>
              <Hint hint={QUESTION_HINTS[q.text]} />
            </div>
            <span className="rate">
              <button
                className={q.rating === 'good' ? 'chip on' : 'chip'}
                onClick={() => rate(q.id!, q.rating === 'good' ? undefined : 'good')}
                aria-label="Dùng tốt"
              >
                👍
              </button>
              <button
                className={q.rating === 'awkward' ? 'chip on' : 'chip'}
                onClick={() => rate(q.id!, q.rating === 'awkward' ? undefined : 'awkward')}
                aria-label="Nghe gượng"
              >
                😬
              </button>
            </span>
          </li>
        ))}
      </ul>

      <form className="card" onSubmit={add}>
        <input
          placeholder="Thêm câu hỏi theo giọng của bạn"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <label className="row">
          <input type="checkbox" checked={careful} onChange={(e) => setCareful(e.target.checked)} />
          <span>🟡 Nên đợi quen hơn</span>
        </label>
        <button type="submit">Thêm câu hỏi</button>
      </form>

      <h3>Câu hỏi nối tiếp (dùng mọi lúc)</h3>
      <ul className="list">
        {FOLLOW_UP_STARTERS.map((s) => (
          <li key={s} className="note">{s}</li>
        ))}
      </ul>
    </section>
  )
}
