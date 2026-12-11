// Sổ quỹ của nhóm: mỗi người phải góp bao nhiêu (tính từ điểm danh), đã nộp bao nhiêu (thủ quỹ ghi), còn thiếu bao nhiêu.
// Thủ quỹ / chủ nhóm chạm vào một người để ghi tiền nộp. Ai cũng xuất được file Excel.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { errText } from '@/lib/supabase'
import { readCache, writeCache } from '@/shared/cache'
import { useRefresh } from '@/shared/refresh'
import Loader from '@/shared/ui/Loader'
import {
  ROLE_LABEL, canKeepFund, deletePayment, groupLedger, groupPayments, money, recordPayment, vnToday,
  type Group, type LedgerRow, type Payment, type Role,
} from './api'

const QUICK = [10_000, 20_000, 50_000, 100_000, 200_000]

const fmtDay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`
const parseMoney = (s: string) => Number(s.replace(/[^\d]/g, '')) || 0

export default function FundLedger({ group, role, meId, version }: { group: Group; role: Role; meId: string; version: number }) {
  type Cached = { rows: LedgerRow[]; pays: Payment[] }
  const cacheKey = `${meId}:fund:${group.id}`
  const [cached] = useState(() => readCache<Cached>(cacheKey))
  const [rows, setRows] = useState<LedgerRow[] | null>(cached?.rows ?? null)
  const [pays, setPays] = useState<Payment[]>(cached?.pays ?? [])
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const keeper = canKeepFund(role)
  // Tải sẵn phần tạo Excel: iPhone chỉ mở bảng chia sẻ nếu nó được gọi ngay sau cú chạm
  const xlsxMod = useRef<Promise<typeof import('@/shared/xlsx')> | null>(null)
  useEffect(() => { xlsxMod.current = import('@/shared/xlsx') }, [])

  const load = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([groupLedger(group.id), groupPayments(group.id)])
      setRows(r)
      setPays(p)
      writeCache(cacheKey, { rows: r, pays: p })
      setError('')
    } catch (e) {
      setError(errText(e))
    }
  }, [group.id, cacheKey])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ
    load()
  }, [load, version])
  useRefresh(load)

  const sorted = useMemo(
    () => [...(rows ?? [])].sort((a, b) => (b.owed - b.paid) - (a.owed - a.paid) || a.display_name.localeCompare(b.display_name, 'vi')),
    [rows],
  )
  const totalOwed = sorted.reduce((n, r) => n + r.owed, 0)
  const totalPaid = sorted.reduce((n, r) => n + r.paid, 0)
  // Người nộp dư không bù cho người còn thiếu
  const totalDue = sorted.reduce((n, r) => n + Math.max(0, r.owed - r.paid), 0)
  const names = useMemo(() => Object.fromEntries((rows ?? []).map((r) => [r.user_id, r.display_name])), [rows])

  // Nhóm tắt quỹ và chưa ai nộp gì thì không cần hiện sổ
  if (group.fund_mode === 'off' && pays.length === 0 && !keeper) return null

  async function exportExcel() {
    setExporting(true)
    try {
      const { buildXlsx, saveFile, XLSX_TYPE } = await (xlsxMod.current ??= import('@/shared/xlsx'))
      const today = vnToday()
      const summary = [
        [`Sổ quỹ nhóm: ${group.name}`],
        [`Thói quen: ${group.habit_emoji} ${group.habit_name}`],
        [`Xuất ngày ${fmtDay(today)}`],
        [],
        ['STT', 'Thành viên', 'Vai trò', 'Phải góp (đ)', 'Đã nộp (đ)', 'Còn thiếu (đ)', 'Trạng thái'],
        ...sorted.map((r, i) => [i + 1, r.display_name, ROLE_LABEL[r.role], r.owed, r.paid, Math.max(0, r.owed - r.paid), status(r).text]),
        ['', 'Tổng cộng', '', totalOwed, totalPaid, totalDue, ''],
      ]
      const history = [
        ['Ngày ghi', 'Thành viên', 'Số tiền (đ)', 'Ghi chú', 'Người ghi'],
        ...[...pays].reverse().map((p) => [
          fmtDay(p.paid_on), names[p.user_id] ?? '(đã rời nhóm)', p.amount, p.note ?? '', (p.recorded_by && names[p.recorded_by]) || '',
        ]),
      ]
      const bytes = buildXlsx([
        { name: 'Tổng hợp', rows: summary, bold: [0, 4, summary.length - 1], widths: [6, 24, 12, 15, 15, 15, 16] },
        { name: 'Lịch sử nộp', rows: history, bold: [0], widths: [12, 24, 14, 32, 20] },
      ])
      const slug = group.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
        .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nhom'
      await saveFile(bytes, `So-quy-${slug}-${today}.xlsx`, XLSX_TYPE)
    } catch (e) {
      setError(errText(e))
    } finally {
      setExporting(false)
    }
  }

  const person = open ? rows?.find((r) => r.user_id === open) : undefined

  return (
    <section className="ledger">
      <div className="board-head">
        <h3>📒 Sổ quỹ</h3>
        <button className="chip ledger-export" onClick={exportExcel} disabled={exporting || !rows}>
          {exporting ? 'Đang tạo…' : '⬇︎ Xuất Excel'}
        </button>
      </div>
      <div className="ledger-sum">
        <span><small>Phải góp</small><b>{money(totalOwed)}</b></span>
        <span><small>Đã nộp</small><b className="ok">{money(totalPaid)}</b></span>
        <span><small>Còn thiếu</small><b className={totalDue ? 'due' : 'ok'}>{money(totalDue)}</b></span>
      </div>
      {keeper && <p className="muted ledger-hint">Bạn là {ROLE_LABEL[role].toLowerCase()}: chạm vào một người để ghi số tiền đã nộp.</p>}
      {error && <p className="error">{error}</p>}
      {!rows && <Loader />}
      <ul className="ledger-list">
        {sorted.map((r) => {
          const st = status(r)
          return (
            <li key={r.user_id}>
              <button className={`ledger-row${r.user_id === meId ? ' me' : ''}`} onClick={() => setOpen(r.user_id)}>
                <span className="board-avatar">{r.avatar}</span>
                <span className="ledger-main">
                  <span className="ledger-top">
                    <span className="ledger-name">{r.display_name}{r.user_id === meId && <span className="muted"> (bạn)</span>}</span>
                    <span className={`ledger-pill ${st.kind}`}>{st.text}</span>
                  </span>
                  <span className="ledger-meta">Đã nộp <b>{money(r.paid)}</b> / {money(r.owed)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {person && (
        <PaySheet
          group={group}
          person={person}
          pays={pays.filter((p) => p.user_id === person.user_id)}
          names={names}
          keeper={keeper}
          onClose={() => setOpen(null)}
          onChanged={load}
        />
      )}
    </section>
  )
}

function status(r: LedgerRow): { kind: 'ok' | 'due' | 'over'; text: string } {
  const d = r.owed - r.paid
  if (d > 0) return { kind: 'due', text: `Thiếu ${money(d)}` }
  if (d < 0) return { kind: 'over', text: `Dư ${money(-d)}` }
  return { kind: 'ok', text: r.owed ? 'Đã đủ ✓' : 'Chưa phải góp' }
}

function PaySheet({ group, person, pays, names, keeper, onClose, onChanged }: {
  group: Group
  person: LedgerRow
  pays: Payment[]
  names: Record<string, string>
  keeper: boolean
  onClose: () => void
  onChanged: () => Promise<void>
}) {
  const due = Math.max(0, person.owed - person.paid)
  const [amount, setAmount] = useState(due ? due.toLocaleString('vi-VN') : '')
  const [note, setNote] = useState('')
  const [refund, setRefund] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const value = parseMoney(amount)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!value) return
    setBusy(true)
    try {
      await recordPayment(group.id, person.user_id, refund ? -value : value, note.trim())
      navigator.vibrate?.(20)
      await onChanged()
      onClose()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove(p: Payment) {
    if (!confirm(`Xoá lần ghi ${money(p.amount)} ngày ${fmtDay(p.paid_on)}?`)) return
    setBusy(true)
    try {
      await deletePayment(p.id)
      await onChanged()
    } catch (err) {
      setError(errText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet pay-sheet" role="dialog" aria-label={`Sổ quỹ của ${person.display_name}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <b>{person.avatar} {person.display_name}</b>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        <div className="ledger-sum">
          <span><small>Phải góp</small><b>{money(person.owed)}</b></span>
          <span><small>Đã nộp</small><b className="ok">{money(person.paid)}</b></span>
          <span><small>{person.paid > person.owed ? 'Dư' : 'Còn thiếu'}</small>
            <b className={due ? 'due' : 'ok'}>{money(Math.abs(person.owed - person.paid))}</b></span>
        </div>

        {keeper && (
          <form className="pay-form" onSubmit={save}>
            <div className="segmented pay-kind">
              <button type="button" className={refund ? 'seg' : 'seg on'} onClick={() => setRefund(false)}>💰 Ghi nộp</button>
              <button type="button" className={refund ? 'seg on' : 'seg'} onClick={() => setRefund(true)}>↩︎ Trả lại</button>
            </div>
            <label className="pay-amount">
              <input
                inputMode="numeric"
                placeholder="0"
                value={amount}
                aria-label="Số tiền"
                onChange={(e) => { const n = parseMoney(e.target.value); setAmount(n ? n.toLocaleString('vi-VN') : '') }}
              />
              <span>đ</span>
            </label>
            <div className="pay-quick">
              {due > 0 && !refund && (
                <button type="button" className="chip" onClick={() => setAmount(due.toLocaleString('vi-VN'))}>Đủ {money(due)}</button>
              )}
              {QUICK.map((q) => (
                <button type="button" key={q} className="chip" onClick={() => setAmount(q.toLocaleString('vi-VN'))}>{money(q)}</button>
              ))}
            </div>
            <input placeholder="Ghi chú: chuyển khoản, tiền mặt…" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="big" disabled={busy || !value}>
              {!value ? 'Nhập số tiền' : refund ? `Ghi trả lại ${money(value)}` : `Xác nhận đã nộp ${money(value)}`}
            </button>
          </form>
        )}
        {error && <p className="error">{error}</p>}

        <h4 className="pay-history-title">Lịch sử nộp</h4>
        {pays.length === 0 ? (
          <p className="muted">Chưa có lần nộp nào{keeper ? '' : ' được thủ quỹ ghi lại'}.</p>
        ) : (
          <ul className="pay-history">
            {pays.map((p) => (
              <li key={p.id}>
                <span className="pay-day">{fmtDay(p.paid_on)}</span>
                <span className="pay-note">
                  {p.note || (p.amount < 0 ? 'Trả lại' : 'Đã nộp')}
                  {p.recorded_by && names[p.recorded_by] && <small> · {names[p.recorded_by]} ghi</small>}
                </span>
                <b className={p.amount < 0 ? 'due' : 'ok'}>{p.amount > 0 ? '+' : ''}{money(p.amount)}</b>
                {keeper && <button className="link sleep-delete" disabled={busy} onClick={() => remove(p)} aria-label="Xoá">✕</button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
