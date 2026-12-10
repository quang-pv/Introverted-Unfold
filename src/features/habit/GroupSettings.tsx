import { useState } from 'react'
import type { Profile } from '@/auth/api'
import { errText } from '@/lib/supabase'
import {
  FUND_LABEL, ROLE_LABEL, leaveGroup, money, newInviteCode, setGroupSleep, setMemberRole, updateGroup,
  type FundMode, type Group, type MemberStat, type Role,
} from './api'
import InviteQR from './InviteQR'

const MODES: { mode: FundMode; desc: string }[] = [
  { mode: 'per_checkin', desc: 'Mỗi lần điểm danh góp một khoản. Quỹ lớn dần theo thói quen của cả nhóm.' },
  { mode: 'per_miss', desc: 'Mỗi ngày bỏ lỡ góp một khoản. Tạo động lực mạnh hơn vì không ai muốn mất tiền.' },
  { mode: 'off', desc: 'Chỉ điểm danh và xếp hạng, không tính tiền.' },
]

interface Props {
  group: Group
  role: Role
  me: Profile
  members: MemberStat[]
  onBack: () => void
  onSaved: () => void
  onLeft: () => void
}

export default function GroupSettings({ group, role, me, members, onBack, onSaved, onLeft }: Props) {
  const isOwner = role === 'owner'
  const [g, setG] = useState(group)
  const [code, setCode] = useState(group.invite_code)
  const [roles, setRoles] = useState<Record<string, Role>>(() => Object.fromEntries(members.map((m) => [m.user_id, m.role])))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(errText(e))
    } finally {
      setBusy(false)
    }
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    run(async () => {
      await updateGroup(g)
      if (g.track_sleep !== group.track_sleep) await setGroupSleep(group.id, g.track_sleep)
      onSaved()
    })
  }

  const changeRole = (userId: string, r: Role) =>
    run(async () => {
      await setMemberRole(group.id, userId, r)
      setRoles((x) => ({ ...x, [userId]: r }))
    })

  const leave = () => {
    if (!confirm(`Rời nhóm "${group.name}"? Lịch sử điểm danh của bạn trong nhóm sẽ bị xoá.`)) return
    run(async () => {
      await leaveGroup(group.id)
      onLeft()
    })
  }

  const sorted = [...members].sort((a, b) => a.display_name.localeCompare(b.display_name, 'vi'))

  return (
    <section>
      <button className="link" onClick={onBack}>← {group.name}</button>
      <h2>{isOwner ? 'Cài đặt nhóm' : 'Thông tin nhóm'}</h2>

      {isOwner ? (
        <form onSubmit={save}>
          <div className="card">
            <b>Tên nhóm</b>
            <input value={g.name} maxLength={60} onChange={(e) => setG({ ...g, name: e.target.value })} required />
            <b>Thói quen chung</b>
            <div className="inline">
              <input className="emoji-input" value={g.habit_emoji} maxLength={4} onChange={(e) => setG({ ...g, habit_emoji: e.target.value })} aria-label="Biểu tượng" />
              <input value={g.habit_name} maxLength={80} onChange={(e) => setG({ ...g, habit_name: e.target.value })} required />
            </div>
          </div>

          <h3>Giấc ngủ</h3>
          <label className="card toggle-row">
            <span>
              <b>😴 Nhóm cùng theo dõi giấc ngủ</b>
              <span className="muted">Thành viên thấy giờ ngủ, giờ dậy, thời lượng và điểm giấc ngủ của nhau. Ghi chú riêng vẫn chỉ mình thấy.</span>
            </span>
            <input type="checkbox" checked={g.track_sleep} onChange={(e) => setG({ ...g, track_sleep: e.target.checked })} />
          </label>

          <h3>Luật quỹ</h3>
          <div className="mode-list">
            {MODES.map((m) => (
              <button
                type="button"
                key={m.mode}
                className={`row mode${g.fund_mode === m.mode ? ' on' : ''}`}
                onClick={() => setG({ ...g, fund_mode: m.mode })}
              >
                <b>{FUND_LABEL[m.mode]}</b>
                <span className="muted">{m.desc}</span>
              </button>
            ))}
          </div>
          {g.fund_mode !== 'off' && (
            <div className="card">
              <b>{g.fund_mode === 'per_checkin' ? 'Số tiền mỗi lượt điểm danh' : 'Số tiền mỗi ngày bỏ lỡ'}</b>
              <div className="tags">
                {[1000, 2000, 5000, 10000].map((a) => (
                  <button type="button" key={a} className={g.fund_amount === a ? 'chip on' : 'chip'} onClick={() => setG({ ...g, fund_amount: a })}>
                    {money(a)}
                  </button>
                ))}
              </div>
              <b>Mức trần mỗi người mỗi tháng</b>
              <div className="tags">
                {[null, 30000, 50000, 100000].map((c) => (
                  <button type="button" key={c ?? 0} className={g.fund_monthly_cap === c ? 'chip on' : 'chip'} onClick={() => setG({ ...g, fund_monthly_cap: c })}>
                    {c ? money(c) : 'Không giới hạn'}
                  </button>
                ))}
              </div>
              <b>Mục tiêu quỹ</b>
              <input
                placeholder="Ví dụ: 2 triệu mua sách cho trẻ em vùng cao"
                maxLength={200}
                value={g.fund_goal ?? ''}
                onChange={(e) => setG({ ...g, fund_goal: e.target.value })}
              />
              <p className="muted">
                App chỉ ghi sổ số tiền mỗi người cam kết, không giữ tiền. Nhóm tự chuyển khoản cho thủ quỹ.
                Đổi luật sẽ tính lại số tiền của cả tháng hiện tại.
              </p>
            </div>
          )}
          <button className="big" disabled={busy}>Lưu thay đổi</button>
        </form>
      ) : (
        <div className="card">
          <p>{group.habit_emoji} <b>{group.habit_name}</b></p>
          <p>💝 {FUND_LABEL[group.fund_mode]}{group.fund_mode !== 'off' && ` · ${money(group.fund_amount)}`}
            {group.fund_monthly_cap ? ` · tối đa ${money(group.fund_monthly_cap)}/tháng` : ''}</p>
          {group.fund_goal && <p>🎯 {group.fund_goal}</p>}
          {group.track_sleep && <p>😴 Nhóm cùng theo dõi giấc ngủ: mọi người thấy giờ ngủ, giờ dậy và điểm của nhau.</p>}
        </div>
      )}

      <h3>Mã mời</h3>
      <div className="card invite">
        <InviteQR code={code} />
        <p className="code big-code selectable">{code}</p>
        {isOwner && (
          <button className="chip" disabled={busy} onClick={() => run(async () => setCode(await newInviteCode(group.id)))}>
            Đổi mã khác (mã cũ hết hiệu lực)
          </button>
        )}
      </div>

      <h3>Thành viên · {members.length}</h3>
      <ul className="list">
        {sorted.map((m) => (
          <li key={m.user_id} className="member-row">
            <span>{m.avatar} {m.display_name}{m.user_id === me.id && ' (bạn)'}</span>
            {isOwner ? (
              <select value={roles[m.user_id]} disabled={busy} onChange={(e) => changeRole(m.user_id, e.target.value as Role)}>
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            ) : (
              <span className="muted">{ROLE_LABEL[m.role]}</span>
            )}
          </li>
        ))}
      </ul>

      {error && <p className="error">{error}</p>}
      <button className="danger" disabled={busy} onClick={leave}>Rời nhóm</button>
    </section>
  )
}
