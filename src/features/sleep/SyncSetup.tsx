// Đồng bộ tự động từ iPhone: app Phím tắt (Shortcuts) đọc dữ liệu ngủ trong ứng dụng Sức khoẻ mỗi sáng
// rồi gửi lên hàm sleep_sync bằng mã đồng bộ riêng của người này. Trình duyệt không đọc trực tiếp được Sức khoẻ.
import { useCallback, useEffect, useState } from 'react'
import { errText } from '@/lib/supabase'
import { SYNC_APIKEY, SYNC_URL, newToken, revokeToken, tokenStatus, type TokenStatus } from './api'

const TOKEN_KEY = 'iu.sleep-token'

export default function SyncSetup({ onSynced }: { onSynced: () => void }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<TokenStatus | null>(null)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  const load = useCallback(async () => {
    try {
      const s = await tokenStatus()
      setStatus(s)
      if (!s.active) {
        localStorage.removeItem(TOKEN_KEY)
        setToken('')
      }
    } catch (e) {
      setError(errText(e))
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải dữ liệu từ máy chủ
    if (open) load()
  }, [open, load])

  async function create() {
    setBusy(true)
    try {
      const t = await newToken()
      localStorage.setItem(TOKEN_KEY, t)
      setToken(t)
      await load()
    } catch (e) {
      setError(errText(e))
    } finally {
      setBusy(false)
    }
  }

  async function revoke() {
    setBusy(true)
    try {
      await revokeToken()
      await load()
    } catch (e) {
      setError(errText(e))
    } finally {
      setBusy(false)
    }
  }

  async function copy(what: string, text: string) {
    await navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(what)
    navigator.vibrate?.(15)
    setTimeout(() => setCopied(''), 1600)
  }

  return (
    <div className="hk-card sync">
      <button className="sync-head" onClick={() => { setOpen((v) => !v); onSynced() }} aria-expanded={open}>
        <span className="hk-icon small">📱</span>
        <span className="sync-head-text">
          <b>Tự đồng bộ từ iPhone</b>
          <span className="hk-sub">Lấy giờ ngủ từ ứng dụng Sức khoẻ, không cần nhập tay</span>
        </span>
        <span className="sync-chevron">{open ? '▾' : '▸'}</span>
      </button>

      {open && (
        <div className="sync-body">
          {!status && <p className="muted">Đang kiểm tra…</p>}
          {status && !status.active && (
            <>
              <p className="muted">
                Dùng app <b>Phím tắt</b> có sẵn trên iPhone: mỗi sáng nó đọc giấc ngủ trong <b>Sức khoẻ</b> (kể cả từ
                Apple Watch) và gửi lên đây. Chỉ bạn xem được dữ liệu này.
              </p>
              <button className="big" disabled={busy} onClick={create}>Bắt đầu cài đặt</button>
            </>
          )}
          {status?.active && (
            <>
              <p className="sync-state">
                ✅ Đang bật
                {status.last_sync_at
                  ? ` · lần đồng bộ gần nhất ${new Date(status.last_sync_at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}`
                  : ' · chưa nhận được dữ liệu lần nào'}
              </p>
              {token ? (
                <>
                  <p className="muted">Chép 3 thông tin này vào phím tắt theo các bước bên dưới:</p>
                  <div className="sync-copies">
                    <CopyField id="url" copied={copied} onCopy={copy} label="1. Địa chỉ (URL)" value={SYNC_URL} />
                    <CopyField id="key" copied={copied} onCopy={copy} label="2. apikey" value={SYNC_APIKEY} secret />
                    <CopyField id="token" copied={copied} onCopy={copy} label="3. Mã đồng bộ của bạn (token)" value={token} secret />
                  </div>
                  <Steps />
                </>
              ) : (
                <p className="muted">Mã đồng bộ đã tạo trên máy khác. Muốn cài trên máy này thì tạo mã mới (mã cũ sẽ ngừng hoạt động).</p>
              )}
              <div className="sync-actions">
                <button className="big light" disabled={busy} onClick={create}>🔄 Tạo mã mới</button>
                <button className="big light danger-text" disabled={busy} onClick={revoke}>Tắt đồng bộ</button>
              </div>
              <p className="muted sync-note">Đêm bạn đã tự nhập hoặc sửa tay sẽ được giữ nguyên, phím tắt không ghi đè.</p>
            </>
          )}
          {error && <p className="error">{error}</p>}
        </div>
      )}
    </div>
  )
}

function CopyField({ id, label, value, secret, copied, onCopy }: {
  id: string
  label: string
  value: string
  secret?: boolean
  copied: string
  onCopy: (id: string, value: string) => void
}) {
  return (
    <button type="button" className="sync-copy" onClick={() => onCopy(id, value)}>
      <span className="sync-copy-label">{label}</span>
      <code className="sync-copy-value">{secret ? `${value.slice(0, 10)}••••••` : value}</code>
      <span className="sync-copy-hint">{copied === id ? 'Đã chép ✓' : 'Chạm để chép'}</span>
    </button>
  )
}

function Steps() {
  return (
    <ol className="sync-steps">
      <li>
        Mở app <b>Phím tắt</b> → tab <b>Phím tắt</b> → bấm <b>＋</b>, đặt tên <i>Đồng bộ giấc ngủ</i>.
      </li>
      <li>
        Thêm tác vụ <b>Tìm mẫu sức khoẻ</b> <small>(Find Health Samples)</small>: chọn loại <b>Phân tích giấc ngủ</b>,
        thêm bộ lọc <b>Ngày bắt đầu</b> · <b>trong 2 ngày qua</b>, sắp xếp theo <b>Ngày bắt đầu</b>.
        Lần đầu iPhone sẽ hỏi quyền đọc Sức khoẻ: bấm <b>Cho phép</b>.
      </li>
      <li>
        Thêm <b>Lặp lại với từng mục</b> <small>(Repeat with Each)</small> trong <i>Mẫu sức khoẻ</i>. Bên trong vòng lặp thêm:
        <ul>
          <li><b>Định dạng ngày</b>: ngày = <i>Mục lặp lại → Ngày bắt đầu</i>, định dạng <b>ISO 8601</b>, bật <b>Bao gồm giờ</b>.</li>
          <li><b>Định dạng ngày</b> thứ hai: tương tự với <i>Mục lặp lại → Ngày kết thúc</i>.</li>
          <li>
            <b>Văn bản</b> <small>(Text)</small>: <code>[Ngày bắt đầu đã định dạng]|[Ngày kết thúc đã định dạng]|[Mục lặp lại → Giá trị]</code>
            <br /><small>(ba phần ngăn bằng dấu gạch đứng |)</small>
          </li>
        </ul>
      </li>
      <li>
        Sau vòng lặp thêm <b>Kết hợp văn bản</b> <small>(Combine Text)</small>: <i>Kết quả lặp lại</i>, tách bằng <b>Dòng mới</b>.
      </li>
      <li>
        Thêm <b>Lấy nội dung của URL</b> <small>(Get Contents of URL)</small>: dán <b>URL</b> (1), bấm mũi tên mở rộng:
        <ul>
          <li>Phương thức: <b>POST</b></li>
          <li>Tiêu đề: thêm <code>apikey</code> = dán <b>apikey</b> (2)</li>
          <li>Phần thân yêu cầu: <b>JSON</b>, thêm 2 trường văn bản: <code>token</code> = dán <b>mã đồng bộ</b> (3), <code>data</code> = <i>Văn bản đã kết hợp</i></li>
        </ul>
      </li>
      <li>Bấm ▶︎ chạy thử. Kết quả có <code>"ok": true</code> là xong, quay lại đây kéo xuống để làm mới.</li>
      <li>
        Cho tự chạy mỗi sáng: tab <b>Tự động hoá</b> → <b>＋</b> → <b>Thời gian trong ngày</b>, chọn 9:00 · Hằng ngày ·
        <b> Chạy ngay</b> → chọn phím tắt <i>Đồng bộ giấc ngủ</i>.
      </li>
    </ol>
  )
}
