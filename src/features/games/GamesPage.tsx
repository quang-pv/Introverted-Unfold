// Sảnh trò chơi nhóm: chọn trò là chơi được ngay. Tên người chơi là tuỳ chọn, chỉ vài trò cần.
import { useState } from 'react'
import './games.css'
import TalkCards from './TalkCards'
import PromptGame from './PromptGame'
import Spy from './Spy'
import Scale from './Scale'
import Picker from './Picker'
import Sip from './Sip'
import { mergeNames } from './names'

const NAMES_KEY = 'noi-chuyen.group-names'

type GameId = 'talk' | 'spy' | 'mostLikely' | 'wouldRather' | 'sync' | 'scale' | 'picker' | 'sip'

const GAMES: { id: GameId; icon: string; name: string; desc: string; players: string; minNames?: number; tone: string }[] = [
  { id: 'picker', icon: '🎡', name: 'Vòng quay may mắn', desc: 'Quay bánh xe tên để chọn ai làm trước, hoặc xếp thứ tự cả nhóm.', players: '2+ người có tên · 1 phút', tone: 'orange' },
  { id: 'talk', icon: '💬', name: 'Thẻ trò chuyện', desc: 'Câu hỏi từ nhẹ đến sâu, lần lượt từng người.', players: '2+ người · 15 phút', tone: 'green' },
  { id: 'mostLikely', icon: '👉', name: 'Ai dễ… nhất?', desc: 'Cùng chỉ tay một lúc, rồi người bị chỉ kể chuyện.', players: '3+ người · 10 phút', tone: 'orange' },
  { id: 'wouldRather', icon: '⚖️', name: 'Bạn chọn bên nào?', desc: 'Hai lựa chọn khó, mỗi phe bảo vệ ý mình.', players: '2+ người · 10 phút', tone: 'purple' },
  { id: 'sync', icon: '🙌', name: 'Đồng điệu', desc: 'Cùng nói một đáp án, xem ai nghĩ giống ai.', players: '2+ người · 5 phút', tone: 'green' },
  { id: 'spy', icon: '🕵️', name: 'Ai là gián điệp?', desc: 'Một người có từ khác. Gợi ý khéo, tìm ra họ.', players: '3+ người có tên · 10 phút', minNames: 3, tone: 'purple' },
  { id: 'scale', icon: '🌡️', name: 'Thang đo', desc: 'Đoán số bí mật từ một ví dụ. Cả nhóm cùng đội.', players: '2+ người · 10 phút', tone: 'orange' },
  { id: 'sip', icon: '🍻', name: 'Một ngụm', desc: 'Rút thẻ, làm theo, ai thua uống một ngụm. Uống gì cũng được.', players: '18+ · 3+ người · 20 phút', tone: 'purple' },
]

function loadNames(): string[] {
  try {
    return JSON.parse(localStorage.getItem(NAMES_KEY) ?? '[]')
  } catch {
    return []
  }
}

export default function GamesPage() {
  const [names, setNames] = useState<string[]>(loadNames)
  const [draft, setDraft] = useState('')
  const [game, setGame] = useState<GameId | null>(null)
  const [editing, setEditing] = useState(false) // đang mở ô nhập tên

  function saveNames(next: string[]) {
    setNames(next)
    localStorage.setItem(NAMES_KEY, JSON.stringify(next))
  }

  function addDraft() {
    const next = mergeNames(names, draft)
    if (next.length > names.length) saveNames(next)
    setDraft('')
  }

  // Đóng ô nhập: tên đang gõ dở vẫn được lưu
  function closeNames() {
    addDraft()
    setEditing(false)
  }

  function play(id: GameId) {
    closeNames()
    setGame(id)
  }

  const exit = () => {
    setGame(null)
    window.scrollTo({ top: 0 })
  }

  // Từ trò cần tên quay về sảnh và mở sẵn ô nhập tên
  const addNames = () => {
    exit()
    setEditing(true)
  }

  if (game === 'talk') return <TalkCards names={names} onExit={exit} />
  if (game === 'spy') return <Spy names={names} onExit={exit} onAddNames={addNames} />
  if (game === 'scale') return <Scale names={names} onExit={exit} />
  if (game === 'sip') return <Sip names={names} onExit={exit} />
  if (game === 'picker') return <Picker names={names} onNames={saveNames} onExit={exit} />
  if (game) return <PromptGame key={game} kind={game} onExit={exit} />

  return (
    <section>
      <p className="muted">Đặt điện thoại giữa bàn hoặc chuyền tay nhau. Chọn một trò để phá băng.</p>

      {!editing ? (
        <button className="names-row" onClick={() => setEditing(true)}>
          <span className="names-row-text">
            <b>👥 {names.length > 0 ? `${names.length} người chơi` : 'Thêm tên người chơi'}</b>
            <span className="muted">{names.length > 0 ? names.join(', ') : 'Không bắt buộc'}</span>
          </span>
          <span className="names-row-go">{names.length > 0 ? 'Sửa' : 'Thêm'}</span>
        </button>
      ) : (
        <div className="card players">
          <div className="names-head">
            <b>Người chơi {names.length > 0 && `(${names.length})`}</b>
            <button className="link" onClick={closeNames}>Xong</button>
          </div>
          <form className="inline" onSubmit={(e) => { e.preventDefault(); addDraft() }}>
            <input autoFocus autoCorrect="off" spellCheck={false} placeholder="Tên, hoặc nhiều tên: An, Bình, Chi" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit">Thêm</button>
          </form>
          {names.length > 0 && (
            <div className="tags" style={{ marginTop: 10, marginBottom: 0 }}>
              {names.map((n) => (
                <button key={n} className="chip on" onClick={() => saveNames(names.filter((x) => x !== n))}>
                  {n} ✕
                </button>
              ))}
            </div>
          )}
          <p className="muted names-hint">Chỉ "Vòng quay may mắn" và "Ai là gián điệp?" cần tên. Trò khác có tên thì app gọi đến lượt từng người.</p>
        </div>
      )}

      <div className="game-list">
        {GAMES.map((g) => {
          const locked = g.minNames !== undefined && names.length < g.minNames
          return (
            <button key={g.id} className={`game-tile ${g.tone}`} onClick={() => play(g.id)}>
              <span className="game-icon">{g.icon}</span>
              <span className="game-body">
                <span className="game-name">{g.name}</span>
                <span className="game-desc">{g.desc}</span>
                <span className="game-meta">{locked ? `🔒 Cần ${g.minNames} người có tên` : g.players}</span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
