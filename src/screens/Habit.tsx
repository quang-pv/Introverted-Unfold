// Tab Thói quen: đăng nhập → chọn/tạo/vào nhóm → điểm danh, xếp hạng, quỹ.
import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  createGroup, errText, getProfile, joinGroup, myGroups, supabase, updateProfile,
  type Group, type Profile, type Role,
} from '../habit/api'
import Login from '../habit/Login'
import GroupHome from '../habit/GroupHome'

const LAST_GROUP = 'noi-chuyen.habit-group'
const PENDING_JOIN = 'noi-chuyen.habit-join'
const AVATARS = ['🙂', '😎', '🐱', '🐶', '🦊', '🐼', '🐸', '🦁', '🐯', '🐧', '🌻', '⚡']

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

export default function Habit() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [joining] = useState(takeJoinCode)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <section>
        <h2>Thói quen cùng nhóm</h2>
        <div className="card">
          <p>Tính năng này cần máy chủ Supabase nhưng app chưa được cấu hình.</p>
          <p className="muted">Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY (xem .env.example) rồi build lại.</p>
        </div>
      </section>
    )
  }
  if (session === undefined) return <p className="muted">Đang tải…</p>
  if (!session) return <Login joining={joining} />
  return <SignedIn userId={session.user.id} />
}

function SignedIn({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [groups, setGroups] = useState<(Group & { role: Role })[] | null>(null)
  const [current, setCurrent] = useState<string | null>(() => localStorage.getItem(LAST_GROUP))
  const [error, setError] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)

  const load = useCallback(async () => {
    try {
      const pending = localStorage.getItem(PENDING_JOIN)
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
      const [p, gs] = await Promise.all([getProfile(userId), myGroups(userId)])
      setProfile(p)
      setGroups(gs)
    } catch (e) {
      setError(errText(e))
    }
  }, [userId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ khi mở tab
    load()
  }, [load])

  function open(id: string | null) {
    setCurrent(id)
    if (id) localStorage.setItem(LAST_GROUP, id)
    else localStorage.removeItem(LAST_GROUP)
    window.scrollTo({ top: 0 })
  }

  if (!groups || !profile) {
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
      <div className="habit-me">
        <button className="link" onClick={() => setEditingProfile((v) => !v)}>
          <span className="me-avatar">{profile.avatar}</span> {profile.display_name} ✏️
        </button>
        <button className="link" onClick={() => supabase!.auth.signOut()}>Đăng xuất</button>
      </div>
      {editingProfile && (
        <ProfileForm profile={profile} onDone={(p) => { setProfile(p); setEditingProfile(false) }} />
      )}

      <h2>Nhóm thói quen</h2>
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

function ProfileForm({ profile, onDone }: { profile: Profile; onDone: (p: Profile) => void }) {
  const [name, setName] = useState(profile.display_name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [error, setError] = useState('')
  async function save(e: React.FormEvent) {
    e.preventDefault()
    try {
      await updateProfile(profile.id, name, avatar)
      onDone({ ...profile, display_name: name.trim(), avatar })
    } catch (err) {
      setError(errText(err))
    }
  }
  return (
    <form className="card" onSubmit={save}>
      <b>Tên hiển thị trong nhóm</b>
      <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} required />
      <div className="tags">
        {AVATARS.map((a) => (
          <button type="button" key={a} className={a === avatar ? 'chip on' : 'chip'} onClick={() => setAvatar(a)}>
            {a}
          </button>
        ))}
      </div>
      <button className="big" disabled={!name.trim()}>Lưu</button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}

function JoinForm({ onJoined }: { onJoined: (g: Group) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      onJoined(await joinGroup(code))
    } catch (err) {
      setError(errText(err))
    }
  }
  return (
    <form className="card" onSubmit={submit}>
      <b>Vào nhóm bằng mã mời</b>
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
