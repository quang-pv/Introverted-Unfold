// Vòng quay may mắn: tên mọi người chia thành các ô màu trên một bánh xe, bấm Quay là bánh xe quay
// rồi chậm dần, dừng ở người được chọn dưới mũi tên. Có thể dán cả danh sách tên một lúc.
import { useEffect, useMemo, useRef, useState } from 'react'
import { mergeNames, splitNames } from './names'
import { GameHeader } from './shared'

const RULES = [
  'Thêm tên mọi người: gõ từng tên, hoặc dán cả danh sách (mỗi dòng một tên, hay cách nhau bằng dấu phẩy).',
  'Bấm "Quay" hoặc chạm vào giữa vòng quay. Vòng quay dừng ở ai thì người đó được chọn.',
  'Bật "Không chọn lại" để người đã được chọn rời khỏi vòng quay, ai cũng đến lượt trước khi quay vòng mới.',
  'Bấm "Xếp thứ tự" để xáo cả nhóm thành một thứ tự: ai trước, ai sau.',
]

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899']
const SPIN_MS = 4800
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function Picker({ names, onNames, onExit }: {
  names: string[]
  onNames: (next: string[]) => void
  onExit: () => void
}) {
  const [draft, setDraft] = useState('')
  const [bulk, setBulk] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<string | null>(null)
  const [noRepeat, setNoRepeat] = useState(true)
  const [picked, setPicked] = useState<string[]>([])
  const [order, setOrder] = useState<string[] | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  // Người còn được quay trúng. Người vừa trúng vẫn nằm trên bánh xe (dưới mũi tên) cho đến lượt quay sau.
  const pool = useMemo(
    () => (noRepeat ? names.filter((n) => !picked.includes(n)) : names),
    [names, picked, noRepeat],
  )
  const shown = useMemo(
    () => (noRepeat && winner ? names.filter((n) => !picked.includes(n) || n === winner) : pool),
    [names, picked, noRepeat, winner, pool],
  )
  const allPicked = noRepeat && names.length > 0 && pool.length === 0

  function addMany(text: string) {
    const next = mergeNames(names, text)
    if (next.length > names.length) onNames(next)
    setDraft('')
    setBulk(false)
  }

  function spin() {
    if (spinning || pool.length < 2) return
    setOrder(null)
    setWinner(null)
    const i = Math.floor(Math.random() * pool.length)
    const seg = 360 / pool.length
    // Ô thứ i nằm từ i*seg đến (i+1)*seg tính theo chiều kim đồng hồ từ đỉnh. Muốn nó dừng dưới mũi tên (đỉnh)
    // thì góc xoay cuối cùng (mod 360) phải là 360 - tâm ô, lệch ngẫu nhiên một chút để không lần nào giống lần nào.
    const jitter = (Math.random() - 0.5) * seg * 0.7
    const target = (360 - (i + 0.5) * seg + jitter + 360) % 360
    const current = ((rotation % 360) + 360) % 360
    const turns = reduceMotion() ? 1 : 6 + Math.floor(Math.random() * 3)
    const next = rotation + turns * 360 + ((target - current + 360) % 360)
    setRotation(next)
    setSpinning(true)
    navigator.vibrate?.(20)
    timer.current = window.setTimeout(() => {
      const w = pool[i]
      setSpinning(false)
      setWinner(w)
      if (noRepeat) setPicked((p) => [...p, w])
      navigator.vibrate?.([40, 60, 40, 60, 80])
    }, reduceMotion() ? 600 : SPIN_MS)
  }

  function makeOrder() {
    setWinner(null)
    setOrder(shuffle(names))
    navigator.vibrate?.(30)
  }

  function reset() {
    setPicked([])
    setWinner(null)
  }

  return (
    <section className="picker">
      <GameHeader title="Vòng quay may mắn" onExit={onExit} rules={RULES} />

      <div className="wheel-wrap">
        <div className="wheel-pointer" aria-hidden="true" />
        <div
          className="wheel"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${reduceMotion() ? 600 : SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.12, 1)` : 'none',
          }}
        >
          <Wheel names={shown.length ? shown : ['?']} />
        </div>
        <button className="wheel-hub" onClick={spin} disabled={spinning || pool.length < 2} aria-label="Quay">
          {spinning ? '…' : 'QUAY'}
        </button>
      </div>

      <div className="wheel-result" aria-live="polite">
        {winner ? (
          <><span className="muted">Người được chọn</span><b className="wheel-winner">🎉 {winner}</b></>
        ) : order ? (
          <ol className="picker-order">{order.map((n) => <li key={n}>{n}</li>)}</ol>
        ) : (
          <span className="muted">
            {allPicked ? 'Ai cũng đã được chọn. Bấm "Làm lại" để quay vòng mới.'
              : pool.length < 2 ? (names.length >= 2 ? 'Chỉ còn 1 người chưa được chọn. Bấm "Làm lại" để quay vòng mới.' : 'Thêm ít nhất 2 tên để quay') : `${pool.length} người trên vòng quay`}
          </span>
        )}
      </div>

      <div className="picker-actions">
        <button className="big" disabled={spinning || pool.length < 2} onClick={spin}>🎡 Quay</button>
        <button className="big light" disabled={spinning || names.length < 2} onClick={makeOrder}>🔀 Xếp thứ tự</button>
      </div>

      <label className="picker-toggle">
        <input type="checkbox" checked={noRepeat} disabled={spinning} onChange={(e) => setNoRepeat(e.target.checked)} />
        Không chọn lại người đã được chọn
      </label>
      {noRepeat && picked.length > 0 && (
        <p className="muted picker-picked">
          Đã chọn: {picked.join(' → ')} <button className="link" disabled={spinning} onClick={reset}>Làm lại</button>
        </p>
      )}

      <div className="card players">
        <div className="players-head">
          <b>Người chơi ({names.length})</b>
          {names.length > 0 && <button className="link" disabled={spinning} onClick={() => { onNames([]); reset() }}>Xoá hết</button>}
        </div>
        {bulk ? (
          <form className="bulk-form" onSubmit={(e) => { e.preventDefault(); addMany(draft) }}>
            <textarea
              autoFocus autoCorrect="off" spellCheck={false}
              rows={5}
              placeholder={'Mỗi dòng một tên, hoặc cách nhau bằng dấu phẩy\nVí dụ: An, Bình, Chi, Dũng'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="bulk-actions">
              <button type="button" className="big light" onClick={() => { setBulk(false); setDraft('') }}>Huỷ</button>
              <button type="submit" className="big" disabled={!splitNames(draft).length}>
                Thêm {splitNames(draft).length || ''} tên
              </button>
            </div>
          </form>
        ) : (
          <>
            <form className="inline" onSubmit={(e) => { e.preventDefault(); addMany(draft) }}>
              <input autoCorrect="off" spellCheck={false} placeholder="Tên (hoặc An, Bình, Chi…)" value={draft} onChange={(e) => setDraft(e.target.value)} enterKeyHint="done" />
              <button type="submit">Thêm</button>
            </form>
            <button className="link bulk-open" onClick={() => setBulk(true)}>📋 Dán cả danh sách</button>
          </>
        )}
        {names.length > 0 && (
          <div className="tags" style={{ marginTop: 10, marginBottom: 0 }}>
            {names.map((n) => (
              <button
                key={n}
                disabled={spinning}
                className={picked.includes(n) && noRepeat ? 'chip' : 'chip on'}
                onClick={() => { onNames(names.filter((x) => x !== n)); setPicked((p) => p.filter((x) => x !== n)) }}
              >
                {n} ✕
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

// Bánh xe SVG: mỗi tên một ô quạt, chữ chạy dọc theo bán kính từ tâm ra mép
function Wheel({ names }: { names: string[] }) {
  const n = names.length
  const seg = 360 / n
  const R = 100
  const font = n <= 6 ? 13 : n <= 10 ? 11 : n <= 16 ? 9 : 7
  // Chữ nằm giữa nút QUAY (bán kính ~30) và mép (~92): cắt tên cho vừa khoảng đó
  const max = Math.max(4, Math.floor(58 / (font * 0.6)))
  const pt = (deg: number, r = R) => {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
  }
  return (
    <svg viewBox="-104 -104 208 208" className="wheel-svg" role="img" aria-label={`Vòng quay ${n} tên`}>
      <circle r="103" fill="#fff" />
      {names.map((name, i) => {
        const a0 = i * seg
        const a1 = (i + 1) * seg
        const color = COLORS[(n % COLORS.length === 1 && i === n - 1 ? i + 2 : i) % COLORS.length]
        const label = name.length > max ? `${name.slice(0, max - 1)}…` : name
        const mid = a0 + seg / 2
        return (
          <g key={`${name}-${i}`}>
            {n === 1 ? (
              <circle r={R} fill={color} />
            ) : (
              <path d={`M0 0 L${pt(a0)} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${pt(a1)} Z`} fill={color} stroke="#fff" strokeWidth="1.5" />
            )}
            {/* Nửa phải: chữ chạy từ tâm ra mép. Nửa trái: lật lại để không bị lộn ngược, vẫn đọc từ trái sang phải */}
            <text
              transform={mid <= 180 ? `rotate(${mid - 90}) translate(${R - 8} 0)` : `rotate(${mid + 90}) translate(${-(R - 8)} 0)`}
              textAnchor={mid <= 180 ? 'end' : 'start'} dominantBaseline="central" fontSize={font} fontWeight="800" fill="#fff"
            >
              {label}
            </text>
          </g>
        )
      })}
      {names.map((_, i) => (
        <circle key={i} cx={pt(i * seg, R - 1).split(' ')[0]} cy={pt(i * seg, R - 1).split(' ')[1]} r="2" fill="#fff" />
      ))}
    </svg>
  )
}
