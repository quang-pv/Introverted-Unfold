import { useState } from 'react'
import './today.css'
import { useNavigate } from 'react-router'
import { useFeatures } from '@/flags/context'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/core/db'
import { ACHIEVEMENTS, XP, award, challengeFor, dayKey, useProgress } from '@/core/progress'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function greeting() {
  const h = new Date().getHours()
  if (h < 11) return 'Chào buổi sáng'
  if (h < 14) return 'Chào buổi trưa'
  if (h < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

// Lối tắt trên màn Hôm nay; mục nào thuộc tính năng đang bị tắt thì tự ẩn
const QUICK = [
  { feature: 'games', path: '/games', icon: '🎲', label: 'Chơi cùng nhóm' },
  { feature: 'people', path: '/people', icon: '🗓️', label: 'Chuẩn bị gặp ai đó' },
  { feature: 'habit', path: '/habit', icon: '🔥', label: 'Điểm danh thói quen' },
  { feature: 'questions', path: '/questions', icon: '💬', label: 'Tìm câu mở lời' },
]

export default function Today() {
  const navigate = useNavigate()
  const { isOn } = useFeatures()
  const p = useProgress()
  const [offset, setOffset] = useState(0)
  const [now] = useState(() => Date.now())
  const pending = useLiveQuery(async () => {
    const open = await db.followUps.filter((f) => !f.done).toArray()
    const people = new Map((await db.people.toArray()).map((x) => [x.id!, x.name]))
    return open.slice(0, 3).map((f) => ({ ...f, name: people.get(f.personId) ?? '' }))
  }, [])

  if (!p) return null

  const { level, xp, stats, weekDays, challengeDone } = p
  const from = level.xp
  const to = level.next?.xp ?? level.xp
  const pct = level.next ? Math.round(((xp - from) / (to - from)) * 100) : 100
  const todayIdx = (new Date(now).getDay() + 6) % 7
  const challenge = challengeFor(now, offset)

  return (
    <section className="today">
      <p className="hello">{greeting()} 👋</p>

      <div className="hero">
        <div className="avatar">{level.icon}</div>
        <div className="hero-body">
          <p className="hero-level">Cấp {level.index + 1}</p>
          <p className="hero-name">{level.name}</p>
          <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <p className="hero-xp">
            {level.next ? `${xp} / ${to} XP để lên "${level.next.name}"` : `${xp} XP · cấp cao nhất`}
          </p>
        </div>
      </div>

      <div className="streak card">
        <div className="streak-top">
          <span className="flame">{stats.streak > 0 ? '🔥' : '🪵'}</span>
          <div>
            <b>{stats.streak > 0 ? `${stats.streak} tuần liên tiếp` : 'Bắt đầu chuỗi tuần'}</b>
            <p className="muted">Mỗi tuần chỉ cần luyện một lần là giữ được chuỗi.</p>
          </div>
        </div>
        <div className="week">
          {WEEKDAYS.map((d, i) => (
            <div key={d} className={`day${weekDays[i] ? ' on' : ''}${i === todayIdx ? ' now' : ''}`}>
              <span className="dot">{weekDays[i] ? '✓' : ''}</span>
              <span className="day-label">{d}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`challenge${challengeDone ? ' done' : ''}`}>
        <p className="challenge-label">🎯 Thử thách hôm nay · +{XP.challenge} XP</p>
        <p className="challenge-text">{challenge}</p>
        {challengeDone ? (
          <p className="challenge-ok">Đã xong hôm nay. Hẹn bạn ngày mai!</p>
        ) : (
          <div className="inline">
            <button className="ghost" onClick={() => setOffset((o) => o + 1)}>Đổi</button>
            <button
              className="grow light"
              onClick={() => award('challenge', XP.challenge, 'Thử thách', `challenge:${dayKey()}`)}
            >
              Mình đã làm ✓
            </button>
          </div>
        )}
      </div>

      <div className="quick">
        {QUICK.filter((q) => isOn(q.feature)).map((q) => (
          <button key={q.path} className="tile" onClick={() => navigate(q.path)}>
            <span className="tile-icon">{q.icon}</span>
            <span>{q.label}</span>
          </button>
        ))}
      </div>

      {isOn('people') && pending && pending.length > 0 && (
        <>
          <h3>Đang chờ bạn hỏi lại</h3>
          <ul className="list cards">
            {pending.map((f) => (
              <li key={f.id}>
                <button className="row" onClick={() => navigate(`/people/${f.personId}`)}>
                  <strong>{f.name}</strong>
                  <span className="muted">{f.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Huy hiệu</h3>
      <div className="badges">
        {ACHIEVEMENTS.map((a) => {
          const v = Math.min(a.value(stats), a.goal)
          const got = v >= a.goal
          return (
            <div key={a.id} className={got ? 'badge got' : 'badge'}>
              <span className="badge-icon">{a.icon}</span>
              <span className="badge-title">{a.title}</span>
              <span className="badge-progress">{got ? 'Đã đạt' : `${v}/${a.goal}`}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
