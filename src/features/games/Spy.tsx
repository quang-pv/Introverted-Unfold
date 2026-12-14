// Ai là gián điệp: chuyền máy để mỗi người xem từ bí mật, rồi cả nhóm mô tả và tìm ra người khác từ.
import { useState } from 'react'
import { XP, award } from '@/core/progress'
import { WORD_PAIRS } from './data'
import { GameHeader } from './shared'
import { pick, shuffle } from './deck'

type Mode = 'similar' | 'blank'
interface Role {
  name: string
  word: string | null
  spy: boolean
}

const RULES = [
  'Chuyền máy lần lượt. Mỗi người bấm xem từ bí mật của mình, nhớ rồi ẩn đi.',
  'Cả nhóm có chung một từ. Gián điệp có từ gần giống (hoặc không có từ nào).',
  'Đi vòng tròn, mỗi người nói một câu gợi ý về từ của mình, đừng nói thẳng từ.',
  'Sau 2 vòng, cả nhóm bàn và cùng chỉ vào người nghi là gián điệp.',
]

export default function Spy({ names, onExit, onAddNames }: { names: string[]; onExit: () => void; onAddNames: () => void }) {
  const [phase, setPhase] = useState<'setup' | 'deal' | 'talk' | 'vote' | 'reveal'>('setup')
  const [mode, setMode] = useState<Mode>('similar')
  const [spyCount, setSpyCount] = useState(1)
  const [roles, setRoles] = useState<Role[]>([])
  const [dealIdx, setDealIdx] = useState(0)
  const [showing, setShowing] = useState(false)
  const [starter, setStarter] = useState('')
  const [votedOut, setVotedOut] = useState<string | null>(null)
  const [pair, setPair] = useState<[string, string]>(['', ''])

  if (names.length < 3) {
    return (
      <section>
        <GameHeader title="Ai là gián điệp?" onExit={onExit} rules={RULES} />
        <div className="card focus">
          <p>Trò này cần ít nhất 3 người có tên. Vì app phải chia từ riêng cho từng người.</p>
        </div>
        <button className="big" onClick={onAddNames}>Thêm người chơi</button>
      </section>
    )
  }

  function deal() {
    const p = pick(WORD_PAIRS)
    // Đổi ngẫu nhiên từ nào là của gián điệp, để không ai đoán theo thứ tự trong danh sách
    const [groupWord, spyWord] = Math.random() < 0.5 ? p : [p[1], p[0]]
    const spies = new Set(shuffle(names).slice(0, names.length >= 6 ? spyCount : 1))
    const next = names.map((name) => ({
      name,
      spy: spies.has(name),
      word: spies.has(name) ? (mode === 'blank' ? null : spyWord) : groupWord,
    }))
    setPair([groupWord, spyWord])
    setRoles(next)
    // Không để gián điệp "trắng" nói đầu tiên, sẽ quá khó cho họ
    const canStart = next.filter((r) => !(mode === 'blank' && r.spy))
    setStarter(pick(canStart).name)
    setDealIdx(0)
    setShowing(false)
    setVotedOut(null)
    setPhase('deal')
  }

  function vote(name: string) {
    setVotedOut(name)
    award('groupCard', XP.groupCard, 'Một ván gián điệp')
    setPhase('reveal')
  }

  if (phase === 'setup') {
    return (
      <section>
        <GameHeader title="Ai là gián điệp?" onExit={onExit} rules={RULES} />
        <h3>Gián điệp nhận được</h3>
        <button className={mode === 'similar' ? 'row level on' : 'row level'} onClick={() => setMode('similar')}>
          <b>Một từ gần giống</b>
          <span className="muted">Gián điệp không biết mình là gián điệp. Dễ chơi, hợp nhóm mới.</span>
        </button>
        <button className={mode === 'blank' ? 'row level on' : 'row level'} onClick={() => setMode('blank')}>
          <b>Không có từ nào</b>
          <span className="muted">Gián điệp biết mình là gián điệp và phải nghe để đoán từ.</span>
        </button>
        {names.length >= 6 && (
          <>
            <h3>Số gián điệp</h3>
            <div className="tags">
              {[1, 2].map((n) => (
                <button key={n} className={n === spyCount ? 'chip on' : 'chip'} onClick={() => setSpyCount(n)}>
                  {n} gián điệp
                </button>
              ))}
            </div>
          </>
        )}
        <p className="muted">Người chơi: {names.join(', ')}</p>
        <button className="big" onClick={deal}>Chia từ</button>
      </section>
    )
  }

  if (phase === 'deal') {
    const r = roles[dealIdx]
    const last = dealIdx === roles.length - 1
    return (
      <section>
        <GameHeader title="Ai là gián điệp?" onExit={onExit} rules={RULES} />
        <p className="muted center">Người {dealIdx + 1}/{roles.length}</p>
        {!showing ? (
          <article className="deal secret" key={`h${dealIdx}`}>
            <p className="who">Chuyền máy cho</p>
            <p className="deal-text big-name">{r.name}</p>
            <p className="hint">Đừng để người khác nhìn thấy màn hình 🙈</p>
          </article>
        ) : (
          <article className="deal lv3" key={`s${dealIdx}`}>
            <p className="who">{r.name}, từ của bạn là</p>
            {r.word ? (
              <p className="deal-text secret-word">{r.word}</p>
            ) : (
              <>
                <p className="deal-text secret-word">🕵️ Gián điệp</p>
                <p className="hint">Bạn không có từ. Nghe kỹ gợi ý của mọi người để đoán từ chung.</p>
              </>
            )}
          </article>
        )}
        {!showing ? (
          <button className="big" onClick={() => setShowing(true)}>Tôi là {r.name}, xem từ</button>
        ) : (
          <button
            className="big"
            onClick={() => {
              setShowing(false)
              if (last) setPhase('talk')
              else setDealIdx(dealIdx + 1)
            }}
          >
            {last ? 'Nhớ rồi, bắt đầu chơi' : 'Nhớ rồi, ẩn đi và chuyền máy'}
          </button>
        )}
      </section>
    )
  }

  if (phase === 'talk') {
    return (
      <section>
        <GameHeader title="Ai là gián điệp?" onExit={onExit} rules={RULES} />
        <article className="deal">
          <p className="who">Bắt đầu từ</p>
          <p className="deal-text big-name">{starter}</p>
          <p className="hint">rồi đi theo vòng tròn</p>
        </article>
        <div className="card">
          <p>🗣️ Mỗi người nói <b>một câu gợi ý</b> về từ của mình. Đừng nói thẳng từ, cũng đừng quá lộ.</p>
          <p className="muted">💡 Ví dụ, nếu từ là <b>Cà phê</b>: nói "Sáng nào mình cũng cần nó" là vừa. Nói "Màu đen, uống với đá" thì lộ quá. Nói "Một thứ" thì mơ hồ quá.</p>
          <p>🔁 Chơi 2 vòng, rồi cả nhóm bàn xem ai đáng nghi.</p>
        </div>
        <button className="big" onClick={() => setPhase('vote')}>Đến lúc bỏ phiếu</button>
      </section>
    )
  }

  if (phase === 'vote') {
    return (
      <section>
        <GameHeader title="Ai là gián điệp?" onExit={onExit} rules={RULES} />
        <p>Đếm 3-2-1 rồi cùng chỉ vào người nghi nhất. Bấm vào người bị chỉ nhiều nhất:</p>
        <div className="vote-grid">
          {roles.map((r) => (
            <button key={r.name} className="tile vote" onClick={() => vote(r.name)}>
              {r.name}
            </button>
          ))}
        </div>
      </section>
    )
  }

  const caught = roles.find((r) => r.name === votedOut)?.spy
  return (
    <section>
      <GameHeader title="Ai là gián điệp?" onExit={onExit} rules={RULES} />
      <article className={`deal ${caught ? '' : 'lv2'}`}>
        <p className="deal-text">{caught ? '🎉 Bắt được gián điệp!' : `😈 ${votedOut} không phải gián điệp!`}</p>
        {caught && mode === 'blank' && (
          <p className="hint">Gián điệp còn một cơ hội: đoán đúng từ chung là gián điệp thắng!</p>
        )}
      </article>
      <div className="card">
        <p>Từ của nhóm: <b>{pair[0]}</b></p>
        {mode === 'similar' && <p>Từ của gián điệp: <b>{pair[1]}</b></p>}
        <p>Gián điệp: <b>{roles.filter((r) => r.spy).map((r) => r.name).join(', ')}</b></p>
      </div>
      <p className="muted">💬 Câu gợi ý nào làm mọi người nghi nhất? Ai diễn giỏi nhất ván này?</p>
      <div className="inline actions">
        <button className="chip" onClick={() => setPhase('setup')}>Cài đặt</button>
        <button className="grow" onClick={deal}>Ván mới</button>
      </div>
    </section>
  )
}
