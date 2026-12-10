// Giấc ngủ: nhập giờ ngủ/giờ dậy mỗi sáng (hoặc tự đồng bộ từ iPhone qua app Phím tắt),
// xem số giờ ngủ, lưới đêm ngủ đủ, giờ ngủ/dậy trung bình. Dữ liệu chỉ chính chủ xem được.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { errText } from '@/lib/supabase'
import { useRefresh } from '@/shared/refresh'
import { addDays, heatStart, vnToday } from '@/shared/days'
import Heatmap from '@/shared/ui/Heatmap'
import Loader from '@/shared/ui/Loader'
import { readCache, writeCache } from '@/shared/cache'
import { useAuth } from '@/auth/context'
import Segmented from '@/shared/ui/Segmented'
import { grade, scoreAll, weekScore } from '@/shared/sleepScore'
import { listSleep, type SleepLog } from './api'
import { QUALITY, avgClock, clockOf, dayLabel, fmtDur, goalStreak } from './calc'
import EntryForm from './EntryForm'
import SyncSetup from './SyncSetup'
import './sleep.css'

const WEEKS = 20
const GOAL_KEY = 'iu.sleep-goal'
const GOALS = ['6', '7', '8', '9'] as const
type Goal = (typeof GOALS)[number]

export default function SleepPage() {
  const today = vnToday()
  const cacheKey = `${useAuth().profile?.id ?? 'me'}:sleep`
  const [logs, setLogs] = useState<SleepLog[] | null>(() => readCache<SleepLog[]>(cacheKey))
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null) // ngày đang sửa
  const [goal, setGoal] = useState<Goal>(() => (localStorage.getItem(GOAL_KEY) as Goal) || '8')
  const goalMin = Number(goal) * 60

  const load = useCallback(async () => {
    try {
      const l = await listSleep(heatStart(today, WEEKS))
      setLogs(l)
      writeCache(cacheKey, l)
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [today, cacheKey])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ
    load()
  }, [load])
  useRefresh(load)

  const byDay = useMemo(() => new Map((logs ?? []).map((l) => [l.day, l])), [logs])
  const scores = useMemo(() => scoreAll(logs ?? []), [logs])
  const minutesByDay = useMemo(() => new Map((logs ?? []).map((l) => [l.day, l.minutes])), [logs])

  if (!logs) return error ? <p className="error">{error}</p> : <Loader />

  const last = byDay.get(today)
  const week = Array.from({ length: 7 }, (_, i) => byDay.get(addDays(today, -i))).filter(Boolean) as SleepLog[]
  const avgMin = week.length ? week.reduce((a, l) => a + l.minutes, 0) / week.length : 0
  const recent = logs.slice(0, 10)
  const wk = weekScore(scores, today)
  const streak = goalStreak(minutesByDay, today, goalMin)
  const lastScore = last && scores.get(last.day)?.total
  const editLog = editing ? byDay.get(editing) : undefined

  function changeGoal(g: Goal) {
    setGoal(g)
    localStorage.setItem(GOAL_KEY, g)
  }

  const saved = () => {
    setEditing(null)
    load()
  }

  return (
    <section className="sleep" style={{ '--hc': '#6366f1' } as React.CSSProperties}>
      {editing !== null ? (
        <EntryForm
          key={editing}
          day={editing}
          today={today}
          log={editLog}
          previous={logs.find((l) => l.day < editing)}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      ) : last ? (
        <div className="hk-card sleep-last">
          <div className="sleep-last-top">
            <span className="muted">Đêm qua {last.source === 'shortcut' && <span className="tag">📱 từ iPhone</span>}</span>
            <button className="link" onClick={() => setEditing(today)}>Sửa</button>
          </div>
          <span className="sleep-big-row">
            <b className="sleep-big">{fmtDur(last.minutes)}</b>
            {lastScore != null && <span className={`sleep-score ${grade(lastScore)}`}>{lastScore}<small>điểm</small></span>}
          </span>
          <span className="sleep-range">
            🌙 {clockOf(last.bed_at)} → ☀️ {clockOf(last.wake_at)}
            {last.quality && <> · {QUALITY[last.quality - 1]}</>}
          </span>
          <GoalBar minutes={last.minutes} goal={goalMin} />
          {streak > 1 && <span className="muted sleep-goaltext">🔥 {streak} đêm liền ngủ đủ mục tiêu</span>}
        </div>
      ) : (
        <EntryForm day={today} today={today} previous={logs[0]} onSaved={saved} />
      )}

      <div className="stats-tiles">
        <div className="stats-tile"><b>{wk.nights ? wk.score : '–'}</b><span>Điểm tuần (0–100)</span></div>
        <div className="stats-tile"><b>{week.length ? fmtDur(avgMin) : '–'}</b><span>Trung bình 7 đêm</span></div>
        <div className="stats-tile"><b>{avgClock(week.map((l) => clockOf(l.bed_at))) ?? '–'}</b><span>Giờ ngủ trung bình</span></div>
        <div className="stats-tile"><b>{avgClock(week.map((l) => clockOf(l.wake_at))) ?? '–'}</b><span>Giờ dậy trung bình</span></div>
        <p className="muted sleep-score-note">Điểm tuần là trung bình 7 đêm, đêm không ghi tính 0. Vào nhóm thói quen có bật 😴 để so điểm với bạn bè.</p>
      </div>

      <h3 className="sec-title">14 đêm gần nhất</h3>
      <div className="hk-card">
        <Bars today={today} byDay={minutesByDay} goal={goalMin} />
      </div>

      <div className="sleep-goal">
        <span>Mục tiêu mỗi đêm</span>
        <Segmented label="Mục tiêu giờ ngủ" value={goal} onChange={changeGoal} options={GOALS.map((g) => ({ value: g, label: `${g}g` }))} />
      </div>

      <h3 className="sec-title">Đêm ngủ đủ · {WEEKS} tuần</h3>
      <div className="hk-card">
        <Heatmap
          today={today}
          weeks={WEEKS}
          value={(d) => Math.min(1, (minutesByDay.get(d) ?? 0) / goalMin)}
          label="Mức ngủ đủ mỗi đêm"
        />
        <p className="muted stats-legend">Ô đậm: ngủ đủ {goal} tiếng. Ô nhạt: ngủ thiếu.</p>
      </div>

      {recent.length > 0 && (
        <>
          <h3 className="sec-title">Gần đây</h3>
          <ul className="sleep-list">
            {recent.map((l) => (
              <li key={l.day}>
                <button className="sleep-row" onClick={() => { setEditing(l.day); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                  <span className="sleep-row-day">{dayLabel(l.day, today)}</span>
                  <span className="sleep-row-time">{clockOf(l.bed_at)} → {clockOf(l.wake_at)}</span>
                  <span className="sleep-row-q">{l.quality ? QUALITY[l.quality - 1] : l.source === 'shortcut' ? '📱' : ''}</span>
                  <span className={`sleep-row-score ${grade(scores.get(l.day)?.total ?? 0)}`}>{scores.get(l.day)?.total}</span>
                  <b className={l.minutes >= goalMin ? 'sleep-row-dur ok' : 'sleep-row-dur'}>{fmtDur(l.minutes)}</b>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {editing === null && last && (
        <button className="link sleep-add-other" onClick={() => setEditing(firstMissing(byDay, today))}>＋ Nhập bù một đêm khác</button>
      )}

      <SyncSetup onSynced={load} />
    </section>
  )
}

function firstMissing(byDay: Map<string, SleepLog>, today: string) {
  for (let i = 0; i < 60; i++) {
    const d = addDays(today, -i)
    if (!byDay.has(d)) return d
  }
  return today
}

function GoalBar({ minutes, goal }: { minutes: number; goal: number }) {
  const diff = minutes - goal
  return (
    <>
      <span className="sleep-goalbar"><span style={{ width: `${Math.min(100, (minutes / goal) * 100)}%` }} /></span>
      <span className="muted sleep-goaltext">
        {diff >= 0 ? `Đủ giấc ✓ hơn mục tiêu ${fmtDur(diff)}` : `Thiếu ${fmtDur(-diff)} so với mục tiêu ${fmtDur(goal)}`}
      </span>
    </>
  )
}

// Cột số giờ ngủ 14 đêm, đường nét đứt là mục tiêu
function Bars({ today, byDay, goal }: { today: string; byDay: Map<string, number>; goal: number }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const top = Math.max(goal * 1.25, ...days.map((d) => byDay.get(d) ?? 0))
  return (
    <div className="sleep-bars" role="img" aria-label="Số giờ ngủ 14 đêm gần nhất">
      <span className="sleep-bars-goal" style={{ bottom: `calc(${(goal / top) * 100}% * 0.82 + 22px)` }} />
      {days.map((d) => {
        const m = byDay.get(d) ?? 0
        return (
          <div key={d} className="sleep-bar">
            <span className={m >= goal ? 'sleep-bar-fill ok' : 'sleep-bar-fill'} style={{ height: `${(m / top) * 82}%` }} />
            <span className={d === today ? 'sleep-bar-day now' : 'sleep-bar-day'}>{Number(d.slice(8))}</span>
          </div>
        )
      })}
    </div>
  )
}
