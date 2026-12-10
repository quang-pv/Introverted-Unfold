// "Giấc ngủ của nhóm": bảng xếp hạng theo điểm giấc ngủ 7 đêm, mỗi người thấy đêm qua của nhau.
// Chỉ hiện khi chủ nhóm bật theo dõi giấc ngủ. Dữ liệu lấy từ nhật ký ngủ (nhập tay hoặc Phím tắt), không cần điểm danh.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { errText } from '@/lib/supabase'
import { readCache, writeCache } from '@/shared/cache'
import { addDays, vnToday } from '@/shared/days'
import { useRefresh } from '@/shared/refresh'
import { GRADE_LABEL, clockOf, fmtDur, grade, scoreAll, weekScore, type ScoreParts } from '@/shared/sleepScore'
import Loader from '@/shared/ui/Loader'
import { groupSleep, type MemberNight, type MemberStat } from './api'

const MEDALS = ['🥇', '🥈', '🥉']

interface Props {
  groupId: string
  meId: string
  members: MemberStat[]
}

interface Row {
  m: MemberStat
  week: { score: number; nights: number }
  last?: MemberNight
  lastScore?: ScoreParts
  dots: (number | null)[] // 7 đêm, cũ → mới
}

export default function GroupSleep({ groupId, meId, members }: Props) {
  const navigate = useNavigate()
  const today = vnToday()
  const cacheKey = `${meId}:group-sleep:${groupId}`
  const [nights, setNights] = useState<MemberNight[] | null>(() => readCache<MemberNight[]>(cacheKey))
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [howOpen, setHowOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const n = await groupSleep(groupId, addDays(today, -15))
      setNights(n)
      writeCache(cacheKey, n)
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [groupId, today, cacheKey])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ
    load()
  }, [load])
  useRefresh(load)

  const rows = useMemo<Row[]>(() => {
    const byUser = new Map<string, MemberNight[]>()
    for (const n of nights ?? []) byUser.set(n.user_id, [...(byUser.get(n.user_id) ?? []), n])
    return members
      .map((m) => {
        const mine = byUser.get(m.user_id) ?? []
        const scores = scoreAll(mine)
        const week = weekScore(scores, today)
        const end = scores.has(today) ? today : addDays(today, -1)
        const last = [...mine].sort((a, b) => b.day.localeCompare(a.day))[0]
        return {
          m,
          week,
          last,
          lastScore: last && scores.get(last.day),
          dots: Array.from({ length: 7 }, (_, i) => scores.get(addDays(end, i - 6))?.total ?? null),
        }
      })
      .sort((a, b) => b.week.score - a.week.score || b.week.nights - a.week.nights)
  }, [nights, members, today])

  const active = rows.filter((r) => r.week.nights > 0)
  const idle = rows.filter((r) => r.week.nights === 0)
  const meIdle = idle.some((r) => r.m.user_id === meId)

  return (
    <div className="gsleep">
      <div className="board-head">
        <h3>😴 Giấc ngủ của nhóm</h3>
        <button className="link small" onClick={() => setHowOpen((v) => !v)}>{howOpen ? 'Ẩn' : 'Cách tính điểm'}</button>
      </div>
      {howOpen && (
        <div className="gsleep-how">
          <p>Mỗi đêm được chấm <b>0–100 điểm</b>, cả nhóm dùng chung một thang:</p>
          <ul>
            <li><b>50đ</b> ngủ đủ 7–9 tiếng</li>
            <li><b>15đ</b> đi ngủ trước 0h</li>
            <li><b>15đ</b> đi ngủ đều giờ như các đêm trước</li>
            <li><b>20đ</b> cảm nhận khi thức dậy 😫→😄</li>
          </ul>
          <p className="muted">Điểm tuần là trung bình 7 đêm gần nhất; đêm không ghi tính 0 điểm.</p>
        </div>
      )}

      {meIdle && nights && (
        <button className="invite-banner gsleep-cta" onClick={() => navigate('/sleep')}>
          <span className="invite-banner-icon">🌙</span>
          <span>
            <b>Bạn chưa ghi giấc ngủ tuần này</b>
            <span>Ghi đêm qua để cả nhóm cùng thấy và tính điểm</span>
          </span>
          <span className="invite-banner-go">Ghi</span>
        </button>
      )}

      {!nights && !error && <Loader />}
      {error && !nights && <p className="error">{error}</p>}

      <ol className="board gsleep-board">
        {active.map((r, i) => {
          const g = grade(r.week.score)
          const isOpen = open === r.m.user_id
          return (
            <li key={r.m.user_id} className={`board-row gsleep-row${r.m.user_id === meId ? ' me' : ''}`}>
              <button className="gsleep-btn" onClick={() => setOpen(isOpen ? null : r.m.user_id)} aria-expanded={isOpen}>
                <span className="board-rank">{MEDALS[i] ?? i + 1}</span>
                <span className="board-avatar">{r.m.avatar}</span>
                <span className="board-main">
                  <span className="board-top">
                    <span className="board-name">{r.m.display_name}{r.m.user_id === meId && <span className="muted"> (bạn)</span>}</span>
                    <span className={`gsleep-score ${g}`}>{r.week.score}</span>
                  </span>
                  {r.last && (
                    <span className="gsleep-last">
                      {r.last.day === today ? 'Đêm qua' : `Ngày ${Number(r.last.day.slice(8))}/${Number(r.last.day.slice(5, 7))}`}
                      {' · '}{clockOf(r.last.bed_at)} → {clockOf(r.last.wake_at)} · {fmtDur(r.last.minutes)}
                    </span>
                  )}
                  <span className="gsleep-dots" aria-label={`${r.week.nights}/7 đêm có ghi`}>
                    {r.dots.map((d, k) => (
                      <span key={k} className={`gsleep-dot${d == null ? '' : ` ${grade(d)}`}`} title={d == null ? 'Không ghi' : `${d} điểm`} />
                    ))}
                    <span className="gsleep-nights">{r.week.nights}/7 đêm · {GRADE_LABEL[g]}</span>
                  </span>
                </span>
              </button>
              {isOpen && r.lastScore && (
                <div className="gsleep-detail">
                  <span>Đêm gần nhất: <b>{r.lastScore.total}</b> điểm</span>
                  <span>⏱ Đủ giờ {r.lastScore.duration}/50</span>
                  <span>🌙 Trước 0h {r.lastScore.bedtime}/15</span>
                  <span>📏 Đều giờ {r.lastScore.regularity}/15</span>
                  <span>🙂 Cảm nhận {r.lastScore.feel}/20</span>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {nights && active.length === 0 && <p className="muted">7 đêm qua chưa ai ghi giấc ngủ.</p>}
      {idle.length > 0 && active.length > 0 && (
        <p className="muted gsleep-idle">Chưa ghi tuần này: {idle.map((r) => `${r.m.avatar} ${r.m.display_name}`).join(' · ')}</p>
      )}
    </div>
  )
}
