// Thói quen cùng nhóm: chọn/tạo/vào nhóm → điểm danh, xếp hạng, quỹ.
// Trang này chỉ hiện khi đã đăng nhập (FeatureRoute lo phần đăng nhập).
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/context'
import { errText } from '@/lib/supabase'
import { createGroup, joinGroup, myGroups, type Group, type Role } from './api'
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
  if (!profile) return <p className="muted">Đang tải hồ sơ…</p>
  return <Groups key={profile.id} joining={joining} />
}

function Groups({ joining }: { joining: string | null }) {
  const profile = useAuth().profile!
  const userId = profile.id
  const [groups, setGroups] = useState<(Group & { role: Role })[] | null>(null)
  const [current, setCurrent] = useState<string | null>(() => localStorage.getItem(LAST_GROUP))
  const [error, setError] = useState('')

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
      setGroups(await myGroups(userId))
    } catch (e) {
      setError(errText(e))
    }
  }, [userId, joining])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ khi mở tab
    load()
  }, [load])
  useRefresh(load)

  function open(id: string | null) {
    setCurrent(id)
    if (id) localStorage.setItem(LAST_GROUP, id)
    else localStorage.removeItem(LAST_GROUP)
    window.scrollTo({ top: 0 })
  }

  if (!groups) {
    return error ? <p className="error">{error}</p> : <p className="muted">Đang tải nhóm…</p>
  }

  const group = groups.find((g) => g.id === current)
  if (group) {
    return (
      <GroupHome
        key={group.id}
        group={group}
        role={group.role}
        me={profile}
        onBack={() => open(null)}
        onChanged={load}
        onLeft={() => { open(null); load() }}
      />
    )
  }

  return (
    <section>
      <p className="habit-hello">
        {profile.avatar} Chào <b>{profile.display_name}</b> · <Link to="/account">đổi tên</Link>
      </p>
      <h2>Nhóm của bạn</h2>
      {error && <p className="error">{error}</p>}
      {groups.length > 0 && (
        <ul className="list cards">
          {groups.map((g) => (
            <li key={g.id}>
              <button className="row group-row" onClick={() => open(g.id)}>
                <span className="group-emoji">{g.habit_emoji}</span>
                <span>
                  <b>{g.name}</b>
                  <span className="muted block">{g.habit_name}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {groups.length === 0 && <p className="muted">Bạn chưa ở nhóm nào. Vào nhóm bằng mã mời, hoặc tự lập nhóm mới.</p>}

      <JoinForm onJoined={(g) => { open(g.id); load() }} />
      <CreateForm onCreated={(g) => { open(g.id); load() }} />
    </section>
  )
}

function JoinForm({ onJoined }: { onJoined: (g: Group) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)

  async function join(c: string) {
    try {
      onJoined(await joinGroup(c))
    } catch (err) {
      setError(errText(err))
    }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault()
    join(code)
  }
  function onScanned(c: string) {
    setScanning(false)
    setCode(c)
    setError('')
    join(c)
  }

  return (
    <form className="card" onSubmit={submit}>
      {scanning && <ScanQR onCode={onScanned} onClose={() => setScanning(false)} />}
      <b>Vào nhóm bằng mã mời</b>
      <button type="button" className="big scan-open" onClick={() => setScanning(true)}>📷 Quét mã QR</button>
      <p className="muted or">hoặc nhập mã 6 ký tự</p>
      <div className="inline">
        <input
          className="code-input"
          placeholder="ABC123"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoCapitalize="characters"
        />
        <button disabled={code.length < 6}>Vào</button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  )
}

const HABIT_IDEAS = [
  { emoji: '🏃', name: 'Vận động 20 phút' },
  { emoji: '📖', name: 'Đọc 10 trang sách' },
  { emoji: '💬', name: 'Bắt chuyện với một người' },
  { emoji: '🧘', name: 'Thiền 5 phút' },
  { emoji: '💧', name: 'Uống đủ 2 lít nước' },
  { emoji: '🌅', name: 'Dậy trước 6h30' },
]

function CreateForm({ onCreated }: { onCreated: (g: Group) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [habit, setHabit] = useState('')
  const [emoji, setEmoji] = useState('✅')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      onCreated(await createGroup(name, habit, emoji))
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  if (!open) return <button className="big" onClick={() => setOpen(true)}>＋ Lập nhóm mới</button>

  return (
    <form className="card" onSubmit={submit}>
      <b>Lập nhóm mới</b>
      <input placeholder="Tên nhóm, ví dụ: Hội chạy sáng" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} required />
      <p className="muted">Thói quen chung của cả nhóm:</p>
      <div className="tags">
        {HABIT_IDEAS.map((h) => (
          <button
            type="button"
            key={h.name}
            className={habit === h.name ? 'chip on' : 'chip'}
            onClick={() => { setHabit(h.name); setEmoji(h.emoji) }}
          >
            {h.emoji} {h.name}
          </button>
        ))}
      </div>
      <div className="inline">
        <input className="emoji-input" value={emoji} maxLength={4} onChange={(e) => setEmoji(e.target.value)} aria-label="Biểu tượng" />
        <input placeholder="Hoặc tự viết thói quen" maxLength={80} value={habit} onChange={(e) => setHabit(e.target.value)} required />
      </div>
      <p className="muted">Mặc định mỗi lượt điểm danh góp 1.000đ vào quỹ. Chủ nhóm đổi được trong phần Cài đặt.</p>
      <button className="big" disabled={busy || !name.trim() || !habit.trim()}>Tạo nhóm</button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
