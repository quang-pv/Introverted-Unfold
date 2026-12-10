// Thống kê của riêng mình qua mọi nhóm thói quen: hôm nay làm được mấy việc, tuần/tháng, lưới tổng hợp, từng thói quen.
// Nằm trong thư mục habit vì dùng chung dữ liệu và thành phần với tính năng Thói quen, nhưng là một tính năng riêng
// trong app/features.ts (có đường dẫn /stats và mục riêng trên thanh dưới).
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '@/auth/context'
import { errText } from '@/lib/supabase'
import { useRefresh } from '@/shared/refresh'
import { groupStats, myDays, myGroups, vnToday, type Group, type MemberStat } from './api'
import Heatmap from '@/shared/ui/Heatmap'
import Loader from '@/shared/ui/Loader'
import { readCache, writeCache } from '@/shared/cache'
import { addDays, habitColor, heatStart, mondayOf } from './look'
import './habit.css'

const WEEKS = 26
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const LAST_GROUP = 'noi-chuyen.habit-group'

interface Row {
  group: Group
  days: Set<string>
  me?: MemberStat
}

export default function StatsPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const today = vnToday()
  const userId = profile?.id
  const cacheKey = `${userId}:stats`
  const [rows, setRows] = useState<Row[] | null>(() => (userId ? readCache<Row[]>(cacheKey) : null))
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!userId) return
    try {
      const groups = await myGroups(userId)
      const since = heatStart(today, WEEKS)
      const data = await Promise.all(
        groups.map(async (g) => {
          const [days, stats] = await Promise.all([myDays(g.id, userId, since), groupStats(g.id)])
          return { group: g, days, me: stats.find((s) => s.user_id === userId) }
        }),
      )
      setRows(data)
      writeCache(cacheKey, data)
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [userId, today, cacheKey])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ
    load()
  }, [load])
  useRefresh(load)

  const sum = useMemo(() => summarize(rows ?? [], today), [rows, today])

  if (!rows) return error ? <p className="error">{error}</p> : <Loader />
  if (rows.length === 0) {
    return (
      <div className="card empty-groups">
        <p>Bạn chưa ở nhóm thói quen nào nên chưa có gì để thống kê.</p>
        <button className="big" onClick={() => navigate('/habit')}>Vào Thói quen</button>
      </div>
    )
  }

  const openGroup = (id: string) => {
    localStorage.setItem(LAST_GROUP, id)
    navigate('/habit')
  }

  return (
    <section className="stats">
      <div className="hk-card stats-today" style={{ '--hc': 'var(--accent)' } as React.CSSProperties}>
        <div className="stats-today-head">
          <span>
            <span className="muted">Hôm nay</span>
            <b className="stats-big">{sum.doneToday}/{rows.length}</b>
            <span className="muted">thói quen đã xong</span>
          </span>
          <Ring value={sum.doneToday / rows.length} />
        </div>
        <ul className="stats-checklist">
          {rows.map((r) => {
            const done = r.days.has(today)
            return (
              <li key={r.group.id}>
                <button className="stats-check-row" onClick={() => openGroup(r.group.id)}>
                  <span className="hk-icon small" style={{ '--hc': habitColor(r.group.id) } as React.CSSProperties}>{r.group.habit_emoji}</span>
                  <span className="stats-check-name">{r.group.habit_name}</span>
                  <span className={done ? 'stats-tick on' : 'stats-tick'} style={{ '--hc': habitColor(r.group.id) } as React.CSSProperties}>
                    {done ? '✓' : ''}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="stats-tiles">
        <Tile value={`${sum.weekDone}/${sum.weekPossible}`} label="Lượt tuần này" />
        <Tile value={`${Math.round(sum.monthRate * 100)}%`} label="Hoàn thành tháng này" />
        <Tile value={`${sum.bestStreak}`} label="Kỷ lục chuỗi ngày" />
        <Tile value={`${sum.perfectDays}`} label="Ngày làm đủ hết" />
      </div>

      <h3 className="sec-title">Tất cả thói quen · {WEEKS} tuần</h3>
      <div className="hk-card" style={{ '--hc': 'var(--accent)' } as React.CSSProperties}>
        <Heatmap
          today={today}
          weeks={WEEKS}
          value={(d) => rows.filter((r) => r.days.has(d)).length / rows.length}
          label="Mức độ hoàn thành mỗi ngày"
        />
        <p className="muted stats-legend">Ô càng đậm là ngày làm được càng nhiều thói quen.</p>
      </div>

      <h3 className="sec-title">Ngày nào bạn chăm nhất</h3>
      <div className="hk-card stats-weekdays">
        {sum.byWeekday.map((n, i) => (
          <div key={WEEKDAYS[i]} className="stats-bar">
            <span className="stats-bar-count">{n}</span>
            <span className="stats-bar-fill" style={{ height: `${sum.maxWeekday ? (n / sum.maxWeekday) * 78 : 0}%` }} />
            <span className="stats-bar-label">{WEEKDAYS[i]}</span>
          </div>
        ))}
      </div>

      <h3 className="sec-title">Từng thói quen · tháng này</h3>
      <div className="hk-list">
        {rows.map((r) => (
          <button
            key={r.group.id}
            className="hk-card stats-habit"
            style={{ '--hc': habitColor(r.group.id) } as React.CSSProperties}
            onClick={() => openGroup(r.group.id)}
          >
            <span className="hk-icon">{r.group.habit_emoji}</span>
            <span className="stats-habit-main">
              <b>{r.group.habit_name}</b>
              <span className="stats-habit-bar"><span style={{ width: `${Math.round(Math.min(1, r.me?.rate ?? 0) * 100)}%` }} /></span>
              <span className="hk-sub">
                {r.me?.done ?? 0}/{r.me?.eligible ?? 0} ngày · 🔥 {r.me?.current_streak ?? 0} · kỷ lục {r.me?.best_streak ?? 0}
              </span>
            </span>
            <b className="stats-habit-rate">{Math.round(Math.min(1, r.me?.rate ?? 0) * 100)}%</b>
          </button>
        ))}
      </div>
    </section>
  )
}

function summarize(rows: Row[], today: string) {
  const doneToday = rows.filter((r) => r.days.has(today)).length
  const monday = mondayOf(today)
  const weekDays: string[] = []
  for (let d = monday; d <= today; d = addDays(d, 1)) weekDays.push(d)
  const weekDone = rows.reduce((n, r) => n + weekDays.filter((d) => r.days.has(d)).length, 0)
  const eligible = rows.reduce((n, r) => n + (r.me?.eligible ?? 0), 0)
  const done = rows.reduce((n, r) => n + (r.me?.done ?? 0), 0)
  const all = new Set(rows.flatMap((r) => [...r.days]))
  const perfectDays = [...all].filter((d) => rows.every((r) => r.days.has(d))).length
  const byWeekday = [0, 0, 0, 0, 0, 0, 0]
  for (const r of rows) {
    for (const d of r.days) {
      const [y, m, dd] = d.split('-').map(Number)
      byWeekday[(new Date(Date.UTC(y, m - 1, dd)).getUTCDay() + 6) % 7]++
    }
  }
  return {
    doneToday,
    weekDone,
    weekPossible: weekDays.length * rows.length,
    monthRate: eligible ? Math.min(1, done / eligible) : 0,
    bestStreak: Math.max(0, ...rows.map((r) => r.me?.best_streak ?? 0)),
    perfectDays,
    byWeekday,
    maxWeekday: Math.max(...byWeekday),
  }
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="stats-tile">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  )
}

// Vòng tròn phần trăm hoàn thành hôm nay
function Ring({ value }: { value: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <svg className="stats-ring" viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
      <circle cx="32" cy="32" r={r} fill="none" stroke="color-mix(in srgb, var(--hc) 16%, transparent)" strokeWidth="8" />
      <circle
        cx="32" cy="32" r={r} fill="none" stroke="var(--hc)" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 32 32)"
      />
      <text x="32" y="36.5" textAnchor="middle" fontSize="13" fontWeight="800" fill="currentColor">{Math.round(value * 100)}%</text>
    </svg>
  )
}
