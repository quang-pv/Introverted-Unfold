import { useCallback, useEffect, useMemo, useState } from 'react'
import { XP, award } from '@/core/progress'
import type { Profile } from '@/auth/api'
import { errText, supabase } from '@/lib/supabase'
import {
  FUND_LABEL, checkIn, groupFundTotal, groupStats, inviteLink, money, myDays, rank,
  todayNotes, undoCheckIn, vnHour, vnToday, type Group, type MemberStat, type Role,
} from './api'
import GroupSettings from './GroupSettings'
import InviteQR from './InviteQR'
import { useRefresh } from '@/shared/refresh'

const MEDALS = ['🥇', '🥈', '🥉']
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function monthOf(day: string, offset: number) {
  const [y, m] = day.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + offset, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`
}

function fundRule(g: Group) {
  if (g.fund_mode === 'off') return 'Nhóm đang tắt quỹ.'
  const cap = g.fund_monthly_cap ? `, tối đa ${money(g.fund_monthly_cap)} mỗi tháng` : ''
  return g.fund_mode === 'per_checkin'
    ? `Mỗi lượt điểm danh góp ${money(g.fund_amount)}${cap}.`
    : `Mỗi ngày bỏ lỡ góp ${money(g.fund_amount)}${cap}.`
}

interface Props {
  group: Group
  role: Role
  me: Profile
  onBack: () => void
  onChanged: () => void
  onLeft: () => void
}

export default function GroupHome({ group, role, me, onBack, onChanged, onLeft }: Props) {
  const today = vnToday()
  const [month, setMonth] = useState(() => monthOf(today, 0))
  const [stats, setStats] = useState<MemberStat[] | null>(null)
  const [mine, setMine] = useState<Set<string>>(new Set())
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [fundTotal, setFundTotal] = useState(0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(false)
  const [showIdle, setShowIdle] = useState(false)
  const [copied, setCopied] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [showQr, setShowQr] = useState(false)

  const thisMonth = monthOf(today, 0)

  const load = useCallback(async () => {
    try {
      const [s, days, n, f] = await Promise.all([
        groupStats(group.id, month),
        myDays(group.id, me.id, monthOf(today, -1)),
        todayNotes(group.id),
        groupFundTotal(group.id),
      ])
      setStats(s)
      setMine(days)
      setNotes(n)
      setFundTotal(f)
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [group.id, me.id, month, today])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ
    load()
  }, [load])
  useRefresh(load)

  // Ai điểm danh thì danh sách của mọi người tự cập nhật
  useEffect(() => {
    const ch = supabase!
      .channel(`checkins:${group.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins', filter: `group_id=eq.${group.id}` }, () => load())
      .subscribe()
    return () => {
      supabase!.removeChannel(ch)
    }
  }, [group.id, load])

  const doneToday = mine.has(today)
  const yesterday = vnToday(-1)
  const canBackfill = !mine.has(yesterday) && vnHour() < 10

  async function act(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
      await load()
    } catch (e) {
      setError(errText(e))
    } finally {
      setBusy(false)
    }
  }

  const doCheckIn = (isYesterday = false) =>
    act(async () => {
      const r = await checkIn(group.id, isYesterday ? '' : note, isYesterday)
      setNote('')
      setNoteOpen(false)
      navigator.vibrate?.([20, 40, 20])
      award('habitCheckin', XP.habitCheckin, `Điểm danh: ${group.habit_name}`, `habit:${group.id}:${r.day}`)
    })

  async function share() {
    const url = inviteLink(group.invite_code)
    const text = `Vào nhóm "${group.name}" cùng giữ thói quen ${group.habit_emoji} ${group.habit_name} nhé! Mã nhóm: ${group.invite_code}`
    if (navigator.share) {
      await navigator.share({ title: group.name, text, url }).catch(() => {})
    } else {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const ranked = useMemo(() => rank(stats ?? []), [stats])
  const active = ranked.filter((s) => s.done > 0)
  const idle = ranked.filter((s) => s.done === 0)
  const me_ = stats?.find((s) => s.user_id === me.id)
  const todayCount = stats?.filter((s) => s.checked_today).length ?? 0

  if (settings) {
    return (
      <GroupSettings
        group={group}
        role={role}
        me={me}
        members={stats ?? []}
        onBack={() => setSettings(false)}
        onSaved={() => { setSettings(false); onChanged() }}
        onLeft={onLeft}
      />
    )
  }

  return (
    <section>
      <div className="group-bar">
        <button className="icon-btn" onClick={onBack} aria-label="Nhóm của tôi">‹</button>
        <span className="group-bar-name">{group.name}</span>
        <button className="icon-btn" onClick={() => setSettings(true)} aria-label={role === 'owner' ? 'Cài đặt' : 'Thông tin'}>⚙️</button>
      </div>

      <div className={`checkin${doneToday ? ' done' : ''}`}>
        <div className="checkin-top">
          <span className="checkin-emoji" aria-hidden="true">{group.habit_emoji}</span>
          <span className="checkin-text">
            <b className="checkin-habit">{group.habit_name}</b>
            <span className="checkin-sub">
              {doneToday ? 'Đã xong ✓' : 'Chưa điểm danh'}
              {me_ && me_.current_streak > 0 && ` · 🔥 ${me_.current_streak} ngày`}
              {me_ && me_.best_streak > me_.current_streak && ` · kỷ lục ${me_.best_streak}`}
            </span>
          </span>
          <button
            className="checkin-btn"
            disabled={busy || doneToday}
            onClick={() => doCheckIn()}
            aria-label={doneToday ? 'Đã điểm danh hôm nay' : 'Điểm danh hôm nay'}
          >
            {busy ? '…' : doneToday ? '✓' : 'Điểm\ndanh'}
          </button>
        </div>

        <Week days={mine} today={today} />

        {!doneToday && (noteOpen ? (
          <input
            className="checkin-note"
            placeholder="Ghi chú ngắn: chạy 3km…"
            maxLength={200}
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        ) : null)}
        <div className="checkin-actions">
          {!doneToday && !noteOpen && <button className="link" onClick={() => setNoteOpen(true)}>✏️ Thêm ghi chú</button>}
          {canBackfill && <button className="link" disabled={busy} onClick={() => doCheckIn(true)}>↩︎ Bù hôm qua</button>}
          {doneToday && <button className="link" disabled={busy} onClick={() => act(() => undoCheckIn(group.id))}>Huỷ điểm danh</button>}
        </div>
      </div>
      {error && <p className="error">{error}</p>}

      <h3 className="sec-title">Hôm nay · {todayCount}/{stats?.length ?? 0} người</h3>
      <div className="today-faces">
        {ranked.filter((s) => s.checked_today).map((s) => (
          <div key={s.user_id} className="face">
            <span className="face-avatar">{s.avatar}</span>
            <span className="face-text">
              <span className="face-name">{s.display_name}</span>
              {notes[s.user_id] && <span className="face-note">{notes[s.user_id]}</span>}
            </span>
          </div>
        ))}
        {todayCount === 0 && <p className="muted">Chưa ai điểm danh. Bạn mở hàng nhé!</p>}
      </div>

      {group.fund_mode !== 'off' && (
        <div className="fund-card">
          <p className="fund-label">💝 Quỹ nhóm · {FUND_LABEL[group.fund_mode]}</p>
          <p className="fund-total">{money(fundTotal)}</p>
          {group.fund_goal && <p className="fund-goal">Mục tiêu: {group.fund_goal}</p>}
          <p className="fund-rule">{fundRule(group)}</p>
          {me_ && month === thisMonth && <p className="fund-mine">Phần của bạn tháng này: <b>{money(me_.fund_month)}</b></p>}
        </div>
      )}

      <div className="board-head">
        <h3>Bảng xếp hạng</h3>
        <div className="month-nav">
          <button className="chip" onClick={() => setMonth((m) => monthOf(m, -1))} aria-label="Tháng trước">‹</button>
          <span>Tháng {Number(month.slice(5, 7))}/{month.slice(0, 4)}</span>
          <button className="chip" disabled={month >= thisMonth} onClick={() => setMonth((m) => monthOf(m, 1))} aria-label="Tháng sau">›</button>
        </div>
      </div>
      {!stats && <p className="muted">Đang tải…</p>}
      <ol className="board">
        {active.map((s, i) => (
          <li key={s.user_id} className={`board-row${s.user_id === me.id ? ' me' : ''}`}>
            <span className="board-rank">{MEDALS[i] ?? i + 1}</span>
            <span className="board-avatar">{s.avatar}</span>
            <span className="board-main">
              <span className="board-name">{s.display_name}{s.role !== 'member' && <span className="tag">{s.role === 'owner' ? 'Chủ nhóm' : 'Thủ quỹ'}</span>}</span>
              <span className="board-bar"><span style={{ width: `${Math.round(s.rate * 100)}%` }} /></span>
              <span className="board-meta">
                {s.done}/{s.eligible} ngày · 🔥 {s.current_streak}
                {group.fund_mode !== 'off' && ` · ${money(s.fund_month)}`}
              </span>
            </span>
            <span className="board-rate">{Math.round(s.rate * 100)}%</span>
          </li>
        ))}
      </ol>
      {stats && active.length === 0 && <p className="muted">Tháng này chưa có lượt điểm danh nào.</p>}
      {idle.length > 0 && (
        <button className="link" onClick={() => setShowIdle((v) => !v)}>
          {showIdle ? 'Ẩn' : 'Xem'} {idle.length} người chưa điểm danh tháng này
        </button>
      )}
      {showIdle && (
        <p className="muted">{idle.map((s) => `${s.avatar} ${s.display_name}`).join(' · ')}</p>
      )}

      <div className="card invite">
        <p><b>Rủ thêm bạn</b> · Mã nhóm <span className="code selectable">{group.invite_code}</span></p>
        {showQr && (
          <>
            <InviteQR code={group.invite_code} />
            <p className="muted">Bạn bè mở app → Thói quen → 📷 Quét mã QR, hoặc quét bằng camera điện thoại.</p>
          </>
        )}
        <div className="invite-actions">
          <button className="big light" onClick={() => setShowQr((v) => !v)}>{showQr ? 'Ẩn mã QR' : '🔳 Hiện mã QR'}</button>
          <button className="big light" onClick={share}>{copied ? 'Đã chép ✓' : '📨 Gửi link'}</button>
        </div>
      </div>
    </section>
  )
}

// Tuần này của riêng mình (T2 → CN): chấm xanh là ngày đã điểm danh
function Week({ days, today }: { days: Set<string>; today: string }) {
  const [y, m, d] = today.split('-').map(Number)
  const now = new Date(Date.UTC(y, m - 1, d))
  const monday = new Date(now)
  monday.setUTCDate(d - ((now.getUTCDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = new Date(monday)
    t.setUTCDate(monday.getUTCDate() + i)
    return t.toISOString().slice(0, 10)
  })
  return (
    <div className="week" aria-label="Tuần này">
      {week.map((day, i) => (
        <span key={day} className={`week-day${days.has(day) ? ' on' : ''}${day === today ? ' now' : ''}${day > today ? ' future' : ''}`}>
          <span className="week-label">{WEEKDAYS[i]}</span>
          <span className="week-dot">{days.has(day) ? '✓' : Number(day.slice(8))}</span>
        </span>
      ))}
    </div>
  )
}
