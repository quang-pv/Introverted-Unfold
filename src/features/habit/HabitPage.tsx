// Thói quen cùng nhóm: chọn/tạo/vào nhóm → điểm danh, xếp hạng, quỹ.
// Trang này chỉ hiện khi đã đăng nhập (FeatureRoute lo phần đăng nhập).
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/auth/context'
import { errText } from '@/lib/supabase'
import { XP, award } from '@/core/progress'
import { checkIn, createGroup, joinGroup, setGroupSleep, myDays, myGroups, vnToday, type Group, type Role } from './api'
import HabitCard from './HabitCard'
import Loader from '@/shared/ui/Loader'
import { readCache, writeCache } from '@/shared/cache'
import { habitColor, heatStart } from './look'

const LIST_WEEKS = 24
import GroupHome from './GroupHome'
import ScanQR from './ScanQR'
import './habit.css'
import { useRefresh } from '@/shared/refresh'

const LAST_GROUP = 'noi-chuyen.habit-group'
const PENDING_JOIN = 'noi-chuyen.habit-join'

// Mã mời đến từ link ?join=ABC123: giữ lại qua bước đăng nhập
function takeJoinCode(): string | null {
  const params = new URLSearchParams(location.search)
  const fromUrl = params.get('join')
  if (fromUrl) {
    localStorage.setItem(PENDING_JOIN, fromUrl.toUpperCase())
    params.delete('join')
    history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`)
  }
  return localStorage.getItem(PENDING_JOIN)
}

export default function HabitPage() {
  const { profile } = useAuth()
  const [joining] = useState(takeJoinCode)
  if (!profile) return <Loader />
  return <Groups key={profile.id} joining={joining} />
}

function Groups({ joining }: { joining: string | null }) {
  const profile = useAuth().profile!
  const userId = profile.id
  type Cached = { groups: (Group & { role: Role })[]; daysBy: Record<string, Set<string>> }
  const cacheKey = `${userId}:habit-list`
  const [cached] = useState(() => readCache<Cached>(cacheKey))
  const [groups, setGroups] = useState<(Group & { role: Role })[] | null>(cached?.groups ?? null)
  const [current, setCurrent] = useState<string | null>(() => localStorage.getItem(LAST_GROUP))
  const [error, setError] = useState('')
  const [daysBy, setDaysBy] = useState<Record<string, Set<string>>>(cached?.daysBy ?? {})
  const [checking, setChecking] = useState<string | null>(null)
  const [openSleep, setOpenSleep] = useState(false) // mở nhóm giấc ngủ kèm sẵn tấm ghi giấc ngủ

  const load = useCallback(async () => {
    try {
      const pending = joining && localStorage.getItem(PENDING_JOIN)
      if (pending) {
        localStorage.removeItem(PENDING_JOIN)
        try {
          const g = await joinGroup(pending)
          localStorage.setItem(LAST_GROUP, g.id)
          setCurrent(g.id)
        } catch (e) {
          setError(errText(e))
        }
      }
      const gs = await myGroups(userId)
      // Ngày đã điểm danh của mình trong từng nhóm, để vẽ lưới và nút ✓ ngay trên danh sách
      const since = heatStart(vnToday(), LIST_WEEKS)
      const days = await Promise.all(gs.map((g) => myDays(g.id, userId, since)))
      const by = Object.fromEntries(gs.map((g, i) => [g.id, days[i]]))
      setDaysBy(by)
      setGroups(gs)
      writeCache(cacheKey, { groups: gs, daysBy: by })
    } catch (e) {
      setError(errText(e))
    }
  }, [userId, joining, cacheKey])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ khi mở tab
    load()
  }, [load])
  useRefresh(load)

  // Bảng đang mở dưới tiêu đề: quét mã, nhập mã tay, hoặc lập nhóm
  const [panel, setPanel] = useState<null | 'scan' | 'join' | 'create'>(null)
  const [joinError, setJoinError] = useState('')

  async function joinByCode(code: string) {
    setJoinError('')
    try {
      const g = await joinGroup(code)
      setPanel(null)
      open(g.id)
      load()
    } catch (e) {
      setJoinError(errText(e))
    }
  }

  // Điểm danh nhanh ngay trên danh sách (không ghi chú). Muốn ghi chú hay bù hôm qua thì mở nhóm.
  async function quickCheck(g: Group) {
    // Nhóm giấc ngủ điểm danh bằng giờ ngủ/dậy: mở nhóm và hiện sẵn phần ghi
    if (g.track_sleep) {
      setOpenSleep(true)
      open(g.id)
      return
    }
    setChecking(g.id)
    try {
      const r = await checkIn(g.id, '', false)
      navigator.vibrate?.([20, 40, 20])
      award('habitCheckin', XP.habitCheckin, `Điểm danh: ${g.habit_name}`, `habit:${g.id}:${r.day}`)
      setDaysBy((m) => ({ ...m, [g.id]: new Set(m[g.id]).add(r.day) }))
    } catch (e) {
      setError(errText(e))
    } finally {
      setChecking(null)
    }
  }

  function open(id: string | null) {
    if (!id) setOpenSleep(false)
    setCurrent(id)
    if (id) localStorage.setItem(LAST_GROUP, id)
    else localStorage.removeItem(LAST_GROUP)
    window.scrollTo({ top: 0 })
  }

  if (!groups) {
    return error ? <p className="error">{error}</p> : <Loader />
  }

  const today = vnToday()
  const group = groups.find((g) => g.id === current)
  if (group) {
    return (
      <GroupHome
        key={group.id}
        group={group}
        role={group.role}
        me={profile}
        onBack={() => { open(null); load() }}
        onChanged={load}
        onLeft={() => { open(null); load() }}
        openSleep={openSleep}
      />
    )
  }

  return (
    <section>
      <div className="groups-head">
        <h2>Nhóm của bạn</h2>
        <button
          className={`icon-btn${panel === 'join' ? ' on' : ''}`}
          onClick={() => setPanel('scan')}
          aria-label="Quét mã QR để vào nhóm"
          title="Quét mã QR"
        >
          📷
        </button>
        <button
          className={`icon-btn accent${panel === 'create' ? ' on' : ''}`}
          onClick={() => setPanel((p) => (p === 'create' ? null : 'create'))}
          aria-label="Lập nhóm mới"
          title="Lập nhóm mới"
        >
          ＋
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      {panel === 'scan' && <ScanQR onCode={(c) => { setPanel(null); joinByCode(c) }} onManual={() => setPanel('join')} onClose={() => setPanel(null)} />}
      {panel === 'join' && <JoinForm onJoin={joinByCode} onClose={() => { setPanel(null); setJoinError('') }} />}
      {panel === 'create' && <CreateForm onCreated={(g) => { setPanel(null); open(g.id); load() }} onClose={() => setPanel(null)} />}
      {joinError && <p className="error">{joinError}</p>}
      {groups.length > 0 && (
        <div className="hk-list">
          {groups.map((g) => {
            const days = daysBy[g.id] ?? new Set<string>()
            return (
              <HabitCard
                key={g.id}
                emoji={g.habit_emoji}
                title={g.habit_name}
                subtitle={g.name}
                color={habitColor(g.id)}
                days={days}
                today={today}
                weeks={LIST_WEEKS}
                done={days.has(today)}
                busy={checking === g.id}
                onCheck={() => quickCheck(g)}
                onOpen={() => open(g.id)}
              />
            )
          })}
        </div>
      )}
      {groups.length === 0 && !panel && (
        <div className="card empty-groups">
          <p>Bạn chưa ở nhóm nào.</p>
          <p className="muted">Bấm <b>📷</b> để quét mã QR bạn bè gửi, hoặc <b>＋</b> để tự lập nhóm.</p>
        </div>
      )}
    </section>
  )
}

function JoinForm({ onJoin, onClose }: { onJoin: (code: string) => Promise<void>; onClose: () => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    await onJoin(code)
    setBusy(false)
  }
  return (
    <form className="card panel" onSubmit={submit}>
      <div className="panel-head">
        <b>Nhập mã mời</b>
        <button type="button" className="link" onClick={onClose}>Đóng</button>
      </div>
      <div className="inline">
        <input
          className="code-input"
          placeholder="ABC123"
          maxLength={6}
          value={code}
          autoFocus
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoCapitalize="characters"
        />
        <button disabled={busy || code.length < 6}>Vào</button>
      </div>
    </form>
  )
}

const HABIT_IDEAS = [
  { emoji: '😴', name: 'Ngủ đủ giấc', sleep: true },
  { emoji: '🏃', name: 'Vận động 20 phút' },
  { emoji: '📖', name: 'Đọc 10 trang sách' },
  { emoji: '💬', name: 'Bắt chuyện với một người' },
  { emoji: '🧘', name: 'Thiền 5 phút' },
  { emoji: '💧', name: 'Uống đủ 2 lít nước' },
  { emoji: '🌅', name: 'Dậy trước 6h30' },
]

function CreateForm({ onCreated, onClose }: { onCreated: (g: Group) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [habit, setHabit] = useState('')
  const [emoji, setEmoji] = useState('✅')
  const [sleep, setSleep] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const g = await createGroup(name, habit, emoji)
      if (sleep) await setGroupSleep(g.id, true)
      onCreated({ ...g, track_sleep: sleep })
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card panel" onSubmit={submit}>
      <div className="panel-head">
        <b>Lập nhóm mới</b>
        <button type="button" className="link" onClick={onClose}>Đóng</button>
      </div>
      <input placeholder="Tên nhóm, ví dụ: Hội chạy sáng" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} required />
      <p className="muted">Thói quen chung của cả nhóm:</p>
      <div className="tags">
        {HABIT_IDEAS.map((h) => (
          <button
            type="button"
            key={h.name}
            className={habit === h.name ? 'chip on' : 'chip'}
            onClick={() => { setHabit(h.name); setEmoji(h.emoji); setSleep(!!h.sleep) }}
          >
            {h.emoji} {h.name}
          </button>
        ))}
      </div>
      <div className="inline">
        <input className="emoji-input" value={emoji} maxLength={4} onChange={(e) => setEmoji(e.target.value)} aria-label="Biểu tượng" />
        <input placeholder="Hoặc tự viết thói quen" maxLength={80} value={habit} onChange={(e) => setHabit(e.target.value)} required />
      </div>
      <label className="toggle-row">
        <span>
          <b>😴 Đây là thói quen giấc ngủ</b>
          <span className="muted">Điểm danh bằng giờ ngủ, giờ dậy. Cả nhóm thấy giấc ngủ và điểm của nhau.</span>
        </span>
        <input type="checkbox" checked={sleep} onChange={(e) => setSleep(e.target.checked)} />
      </label>
      <p className="muted">Mặc định mỗi lượt điểm danh góp 1.000đ vào quỹ. Chủ nhóm đổi được trong phần Cài đặt.</p>
      <button className="big" disabled={busy || !name.trim() || !habit.trim()}>Tạo nhóm</button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
