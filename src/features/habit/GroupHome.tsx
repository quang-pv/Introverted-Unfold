import { useCallback, useEffect, useMemo, useState } from 'react'
import { XP, award } from '@/core/progress'
import type { Profile } from '@/auth/api'
import { errText, supabase } from '@/lib/supabase'
import {
  FUND_LABEL, checkIn, groupFundTotal, groupStats, inviteLink, money, myDays, rank,
  todayNotes, undoCheckIn, vnHour, vnToday, type Group, type MemberStat, type Role,
} from './api'
import GroupSettings from './GroupSettings'
import HabitCard from './HabitCard'
import { habitColor, heatStart } from './look'
import InviteQR from './InviteQR'
import Loader from '@/shared/ui/Loader'
import GroupSleep from './GroupSleep'
import FundLedger from './FundLedger'
import SleepSheet from './sleep/SleepSheet'
import { readCache, writeCache } from '@/shared/cache'
import { useRefresh } from '@/shared/refresh'

const MEDALS = ['🥇', '🥈', '🥉']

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
  /** Mở sẵn tấm ghi giấc ngủ (bấm ✓ ở danh sách nhóm) */
  openSleep?: boolean
}

export default function GroupHome({ group, role, me, onBack, onChanged, onLeft, openSleep }: Props) {
  const today = vnToday()
  const isSleep = group.track_sleep
  // Nhóm giấc ngủ: điểm danh = ghi giờ ngủ, giờ dậy của đêm qua
  const [sleepSheet, setSleepSheet] = useState<string | null>(() => (isSleep && openSleep ? today : null)) // ngày (thức dậy) đang ghi
  const [sleepVersion, setSleepVersion] = useState(0)
  const [month, setMonth] = useState(() => monthOf(today, 0))
  type Cached = { stats: MemberStat[]; mine: Set<string>; notes: Record<string, string>; fundTotal: number }
  const cacheKey = `${me.id}:group:${group.id}`
  const [cached] = useState(() => readCache<Cached>(cacheKey))
  const [stats, setStats] = useState<MemberStat[] | null>(cached?.stats ?? null)
  const [mine, setMine] = useState<Set<string>>(cached?.mine ?? new Set())
  const [notes, setNotes] = useState<Record<string, string>>(cached?.notes ?? {})
  const [fundTotal, setFundTotal] = useState(cached?.fundTotal ?? 0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(false)
  const [showIdle, setShowIdle] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [copiedWhat, setCopiedWhat] = useState<'' | 'code' | 'link'>('')

  const thisMonth = monthOf(today, 0)

  const load = useCallback(async () => {
    try {
      const [s, days, n, f] = await Promise.all([
        groupStats(group.id, month),
        myDays(group.id, me.id, heatStart(today, 20)),
        todayNotes(group.id),
        groupFundTotal(group.id),
      ])
      setStats(s)
      setMine(days)
      setNotes(n)
      setFundTotal(f)
      // Chỉ lưu tháng hiện tại: đó là màn hình hiện ra khi mở nhóm
      if (month === monthOf(today, 0)) writeCache(cacheKey, { stats: s, mine: days, notes: n, fundTotal: f })
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [group.id, me.id, month, today, cacheKey])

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

  async function sleepSaved() {
    const wasDone = mine.has(today)
    setSleepSheet(null)
    await load()
    setSleepVersion((v) => v + 1)
    if (!wasDone) {
      navigator.vibrate?.([20, 40, 20])
      award('habitCheckin', XP.habitCheckin, `Điểm danh: ${group.habit_name}`, `habit:${group.id}:${today}`)
    }
  }

  const link = inviteLink(group.invite_code)
  const shareText = `Vào nhóm "${group.name}" cùng giữ thói quen ${group.habit_emoji} ${group.habit_name} nhé! Mã nhóm: ${group.invite_code}`

  async function copy(what: 'code' | 'link') {
    await navigator.clipboard?.writeText(what === 'code' ? group.invite_code : `${shareText}\n${link}`).catch(() => {})
    setCopiedWhat(what)
    navigator.vibrate?.(15)
    setTimeout(() => setCopiedWhat(''), 1800)
  }

  async function share() {
    if (navigator.share) await navigator.share({ title: group.name, text: shareText, url: link }).catch(() => {})
    else await copy('link')
  }

  const ranked = useMemo(() => rank(stats ?? []), [stats])
  const active = ranked.filter((s) => s.done > 0)
  const idle = ranked.filter((s) => s.done === 0)
  const me_ = stats?.find((s) => s.user_id === me.id)
  const todayCount = stats?.filter((s) => s.checked_today).length ?? 0
  const monthCount = [...mine].filter((d) => d.startsWith(today.slice(0, 7))).length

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
        <button className="icon-btn accent" onClick={() => setShowShare(true)} aria-label="Mời bạn vào nhóm"><ShareIcon /></button>
        <button className="icon-btn" onClick={() => setSettings(true)} aria-label={role === 'owner' ? 'Cài đặt' : 'Thông tin'}>⚙️</button>
      </div>

      <HabitCard
        emoji={group.habit_emoji}
        title={group.habit_name}
        subtitle={isSleep
          ? doneToday ? (notes[me.id] ?? 'Đã ghi giấc ngủ đêm qua') : 'Chạm ✓ để ghi giấc ngủ đêm qua'
          : doneToday ? 'Đã xong hôm nay' : 'Chưa điểm danh hôm nay'}
        color={habitColor(group.id)}
        days={mine}
        today={today}
        done={doneToday}
        busy={busy}
        onCheck={() => (isSleep ? setSleepSheet(today) : doCheckIn())}
      >
        <div className="hk-stats">
          <span><b>{me_?.current_streak ?? 0}</b> ngày liền</span>
          <span><b>{me_?.best_streak ?? 0}</b> kỷ lục</span>
          <span><b>{monthCount}</b> tháng này</span>
        </div>
        {isSleep ? (
          <div className="checkin-actions">
            {doneToday && <button className="link" onClick={() => setSleepSheet(today)}>✏️ Sửa giấc ngủ</button>}
            {!mine.has(yesterday) && <button className="link" onClick={() => setSleepSheet(yesterday)}>↩︎ Ghi bù đêm trước</button>}
          </div>
        ) : <>
        {!doneToday && noteOpen && (
          <input
            className="checkin-note"
            placeholder="Ghi chú ngắn: chạy 3km…"
            maxLength={200}
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
        <div className="checkin-actions">
          {!doneToday && !noteOpen && <button className="link" onClick={() => setNoteOpen(true)}>✏️ Thêm ghi chú</button>}
          {canBackfill && <button className="link" disabled={busy} onClick={() => doCheckIn(true)}>↩︎ Bù hôm qua</button>}
          {doneToday && <button className="link" disabled={busy} onClick={() => act(() => undoCheckIn(group.id))}>Huỷ điểm danh</button>}
        </div>
        </>}
      </HabitCard>
      {error && <p className="error">{error}</p>}

      {stats && stats.length <= 1 && (
        <button className="invite-banner" onClick={() => setShowShare(true)}>
          <span className="invite-banner-icon">👋</span>
          <span>
            <b>Nhóm mới có mình bạn</b>
            <span>Mời bạn bè vào để cùng giữ thói quen</span>
          </span>
          <span className="invite-banner-go">Mời</span>
        </button>
      )}

      <h3 className="sec-title">Hôm nay · {todayCount}/{stats?.length ?? 0} người</h3>
      <ul className="today-list">
        {[...ranked].sort((x, y) => Number(y.checked_today) - Number(x.checked_today)).map((s) => (
          <li key={s.user_id} className={s.checked_today ? 'today-item done' : 'today-item'}>
            <span className="today-avatar">{s.avatar}</span>
            <span className="today-text">
              <span className="today-name">{s.display_name}{s.user_id === me.id && <span className="muted"> (bạn)</span>}</span>
              <span className="today-note">{s.checked_today ? (notes[s.user_id] || 'Đã điểm danh') : 'Chưa điểm danh'}</span>
            </span>
            <span className="today-tick" style={{ '--hc': habitColor(group.id) } as React.CSSProperties}>{s.checked_today ? '✓' : ''}</span>
          </li>
        ))}
      </ul>

      {isSleep && stats && (
        <GroupSleep key={sleepVersion} groupId={group.id} meId={me.id} members={stats} onLog={() => setSleepSheet(today)} />
      )}
      {sleepSheet && <SleepSheet day={sleepSheet} today={today} onClose={() => setSleepSheet(null)} onSaved={sleepSaved} />}

      {group.fund_mode !== 'off' && (
        <div className="fund-card">
          <p className="fund-label">💝 Quỹ nhóm · {FUND_LABEL[group.fund_mode]}</p>
          <p className="fund-total">{money(fundTotal)}</p>
          {group.fund_goal && <p className="fund-goal">Mục tiêu: {group.fund_goal}</p>}
          <p className="fund-rule">{fundRule(group)}</p>
          {me_ && month === thisMonth && <p className="fund-mine">Phần của bạn tháng này: <b>{money(me_.fund_month)}</b></p>}
        </div>
      )}
      <FundLedger group={group} role={role} meId={me.id} version={fundTotal} />

      <div className="board-head">
        <h3>Bảng xếp hạng</h3>
        <div className="month-nav">
          <button className="chip" onClick={() => setMonth((m) => monthOf(m, -1))} aria-label="Tháng trước">‹</button>
          <span>Tháng {Number(month.slice(5, 7))}/{month.slice(0, 4)}</span>
          <button className="chip" disabled={month >= thisMonth} onClick={() => setMonth((m) => monthOf(m, 1))} aria-label="Tháng sau">›</button>
        </div>
      </div>
      {!stats && <Loader />}
      <ol className="board">
        {active.map((s, i) => (
          <li key={s.user_id} className={`board-row${s.user_id === me.id ? ' me' : ''}`}>
            <span className="board-rank">{MEDALS[i] ?? i + 1}</span>
            <span className="board-avatar">{s.avatar}</span>
            <span className="board-main">
              <span className="board-top">
                <span className="board-name">{s.display_name}</span>
                {s.role !== 'member' && <span className="tag">{s.role === 'owner' ? 'Chủ nhóm' : 'Thủ quỹ'}</span>}
                <span className="board-rate">{Math.round(Math.min(1, s.rate) * 100)}%</span>
              </span>
              <span className="board-bar"><span style={{ width: `${Math.round(Math.min(1, s.rate) * 100)}%` }} /></span>
              <span className="board-meta">
                <span>📅 {s.done}/{s.eligible} ngày</span>
                <span>🔥 {s.current_streak} ngày liền</span>
                {group.fund_mode !== 'off' && <span>💝 {money(s.fund_month)}</span>}
              </span>
            </span>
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

      <button className="big light invite-bottom" onClick={() => setShowShare(true)}>👋 Mời bạn vào nhóm</button>

      {showShare && (
        <div className="sheet-backdrop" onClick={() => setShowShare(false)}>
          <div className="sheet" role="dialog" aria-label="Mời bạn vào nhóm" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grip" />
            <div className="sheet-head">
              <b>Mời bạn vào “{group.name}”</b>
              <button className="icon-btn" onClick={() => setShowShare(false)} aria-label="Đóng">✕</button>
            </div>
            <button className="big share-main" onClick={share}><ShareIcon /> Gửi link mời</button>
            <div className="share-grid">
              <button className="share-tile" onClick={() => copy('code')}>
                <span className="share-tile-label">Mã nhóm</span>
                <span className="share-code">{group.invite_code}</span>
                <span className="share-tile-hint">{copiedWhat === 'code' ? 'Đã chép ✓' : 'Chạm để chép'}</span>
              </button>
              <button className="share-tile" onClick={() => copy('link')}>
                <span className="share-tile-label">Link mời</span>
                <span className="share-link">🔗</span>
                <span className="share-tile-hint">{copiedWhat === 'link' ? 'Đã chép ✓' : 'Chạm để chép'}</span>
              </button>
            </div>
            <div className="share-qr">
              <InviteQR code={group.invite_code} />
              <p className="muted">Bạn bè quét bằng camera điện thoại, hoặc mở app → Thói quen → 📷</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3M7 8l5-5 5 5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  )
}
