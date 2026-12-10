// Quản trị: bật/tắt tính năng cho mọi người (cài đặt chung) hoặc cho từng tài khoản (cài đặt riêng).
// Cài đặt riêng luôn thắng cài đặt chung. Người chưa đăng nhập chỉ theo cài đặt chung.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { TOGGLEABLE } from '@/app/features'
import { useAuth } from '@/auth/context'
import { useFeatures } from '@/flags/context'
import { errText } from '@/lib/supabase'
import Segmented from '@/shared/ui/Segmented'
import Switch from '@/shared/ui/Switch'
import type { FlagMap } from '@/flags/resolve'
import { globalFlags, listUsers, setAdmin, setGlobalFeature, setUserFeature, type AdminUser } from './api'
import './admin.css'
import { useRefresh } from '@/shared/refresh'
import Loader from '@/shared/ui/Loader'

type Tab = 'features' | 'users'

export default function AdminPage() {
  const { profile } = useAuth()
  const { reload: reloadMyFlags } = useFeatures()
  const [tab, setTab] = useState<Tab>('features')
  const [global, setGlobal] = useState<FlagMap | null>(null)
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [openUser, setOpenUser] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [g, u] = await Promise.all([globalFlags(), listUsers()])
      setGlobal(g)
      setUsers(u)
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu quản trị
    load()
  }, [load])
  useRefresh(load)

  // Mỗi thay đổi: ghi lên máy chủ, tải lại danh sách, và tải lại cờ của chính mình (nếu mình bị ảnh hưởng)
  async function act(fn: () => Promise<void>, optimistic?: () => void) {
    optimistic?.() // đổi giao diện ngay, máy chủ trả về sẽ ghi đè lại
    try {
      await fn()
      await Promise.all([load(), reloadMyFlags()])
    } catch (e) {
      setError(errText(e))
    }
  }

  const user = users?.find((u) => u.id === openUser)
  if (user && global) {
    return (
      <UserDetail
        user={user}
        global={global}
        isSelf={user.id === profile?.id}
        onBack={() => setOpenUser(null)}
        onSet={(feature, enabled) => act(() => setUserFeature(user.id, feature, enabled), () =>
          setUsers((list) => list?.map((u) => {
            if (u.id !== user.id) return u
            const overrides = { ...u.overrides }
            if (enabled === null) delete overrides[feature]
            else overrides[feature] = enabled
            return { ...u, overrides }
          }) ?? null))}
        onAdmin={(v) => act(() => setAdmin(user.id, v), () =>
          setUsers((list) => list?.map((u) => (u.id === user.id ? { ...u, is_admin: v } : u)) ?? null))}
        error={error}
      />
    )
  }

  return (
    <section>
      <Segmented<Tab>
        label="Mục quản trị"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'features', label: '🧩 Tính năng' },
          { value: 'users', label: `👥 Người dùng${users ? ` (${users.length})` : ''}` },
        ]}
      />
      {error && <p className="error">{error}</p>}
      {!global || !users ? (
        <Loader />
      ) : tab === 'features' ? (
        <FeaturesTab global={global} users={users} onToggle={(id, v) => act(() => setGlobalFeature(id, v), () => setGlobal((g) => ({ ...g, [id]: v })))} />
      ) : (
        <UsersTab users={users} global={global} onOpen={setOpenUser} />
      )}
    </section>
  )
}

function FeaturesTab({ global, users, onToggle }: {
  global: FlagMap
  users: AdminUser[]
  onToggle: (id: string, enabled: boolean) => void
}) {
  return (
    <>
      <p className="muted">
        Cài đặt chung áp cho mọi người, kể cả khách chưa đăng nhập. Muốn khác đi cho riêng ai, vào tab Người dùng.
      </p>
      <ul className="admin-list">
        {TOGGLEABLE.map((f) => {
          const on = global[f.id] ?? f.defaultEnabled ?? true
          const custom = users.filter((u) => f.id in u.overrides).length
          return (
            <li key={f.id} className="admin-row">
              <span className="admin-icon">{f.icon}</span>
              <span className="admin-main">
                <b>{f.title}</b>
                <span className="muted">{f.description}</span>
                {custom > 0 && <span className="admin-note">{custom} người có cài đặt riêng</span>}
              </span>
              <Switch label={`Bật ${f.title} cho mọi người`} checked={on} onChange={(v) => onToggle(f.id, v)} />
            </li>
          )
        })}
      </ul>
    </>
  )
}

function UsersTab({ users, global, onOpen }: { users: AdminUser[]; global: FlagMap; onOpen: (id: string) => void }) {
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return users.filter((u) => !s || u.display_name.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s))
  }, [users, q])

  return (
    <>
      <input type="search" placeholder="Tìm theo tên hoặc email" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="admin-list">
        {shown.map((u) => {
          const hidden = TOGGLEABLE.filter((f) => !(u.overrides[f.id] ?? global[f.id] ?? f.defaultEnabled ?? true))
          return (
            <li key={u.id}>
              <button className="admin-row as-button" onClick={() => onOpen(u.id)}>
                <span className="admin-icon">{u.avatar}</span>
                <span className="admin-main">
                  <b>{u.display_name} {u.is_admin && <span className="tag">Quản trị</span>}</b>
                  <span className="muted">{u.email}</span>
                  <span className="admin-note">
                    {hidden.length ? `Đang ẩn: ${hidden.map((f) => f.short ?? f.title).join(', ')}` : 'Thấy mọi tính năng đang bật'}
                  </span>
                </span>
                <span className="chev">›</span>
              </button>
            </li>
          )
        })}
      </ul>
      {shown.length === 0 && <p className="muted">Không có ai khớp.</p>}
    </>
  )
}

type Choice = 'default' | 'on' | 'off'

function UserDetail({ user, global, isSelf, onBack, onSet, onAdmin, error }: {
  user: AdminUser
  global: FlagMap
  isSelf: boolean
  onBack: () => void
  onSet: (feature: string, enabled: boolean | null) => void
  onAdmin: (v: boolean) => void
  error: string
}) {
  const fmt = (s: string | null) => (s ? new Date(s).toLocaleDateString('vi-VN') : 'chưa')
  return (
    <section>
      <button className="link" onClick={onBack}>← Người dùng</button>
      <div className="profile-head">
        <span className="profile-avatar">{user.avatar}</span>
        <div>
          <p className="profile-name">{user.display_name}</p>
          <p className="muted">{user.email}</p>
          <p className="muted">Tham gia {fmt(user.created_at)} · Lần cuối đăng nhập {fmt(user.last_sign_in_at)}</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}

      <h3>Tính năng của {isSelf ? 'bạn' : user.display_name}</h3>
      <ul className="admin-list">
        {TOGGLEABLE.map((f) => {
          const base = global[f.id] ?? f.defaultEnabled ?? true
          const choice: Choice = f.id in user.overrides ? (user.overrides[f.id] ? 'on' : 'off') : 'default'
          return (
            <li key={f.id} className="admin-row column">
              <span className="admin-title"><span className="admin-icon small">{f.icon}</span> <b>{f.title}</b></span>
              <Segmented<Choice>
                label={`Cài đặt ${f.title} cho ${user.display_name}`}
                value={choice}
                onChange={(c) => onSet(f.id, c === 'default' ? null : c === 'on')}
                options={[
                  { value: 'default', label: `Chung · ${base ? 'bật' : 'tắt'}` },
                  { value: 'on', label: 'Bật' },
                  { value: 'off', label: 'Tắt' },
                ]}
              />
            </li>
          )
        })}
      </ul>

      <h3>Quyền</h3>
      <div className="admin-row">
        <span className="admin-icon">🛡️</span>
        <span className="admin-main">
          <b>Quản trị viên</b>
          <span className="muted">Được vào trang này và đổi cài đặt của mọi người.</span>
        </span>
        <Switch label="Quản trị viên" checked={user.is_admin} onChange={onAdmin} />
      </div>
    </section>
  )
}
