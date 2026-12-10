import { useEffect, useRef, useState } from 'react'
import { codeFromQr } from './qr'

// Quét mã QR mời vào nhóm bằng camera sau. Nhận cả link mời (…/habit?join=ABC123) lẫn mã 6 ký tự.
// Thư viện quét chỉ tải khi mở màn hình này, để app mở nhanh.

export default function ScanQR({ onCode, onClose, onManual }: { onCode: (code: string) => void; onClose: () => void; onManual?: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  const [wrong, setWrong] = useState(false)
  // Giữ hàm mới nhất mà không khởi động lại camera mỗi lần trang cha vẽ lại
  const onCodeRef = useRef(onCode)
  useEffect(() => {
    onCodeRef.current = onCode
  })

  useEffect(() => {
    let scanner: import('qr-scanner').default | null = null
    let stopped = false
    let done = false
    import('qr-scanner').then(async ({ default: QrScanner }) => {
      if (stopped || !video.current) return
      scanner = new QrScanner(
        video.current,
        (res) => {
          const code = codeFromQr(res.data)
          if (!code) return setWrong(true)
          if (done) return
          done = true
          navigator.vibrate?.(30)
          scanner?.stop()
          onCodeRef.current(code)
        },
        { preferredCamera: 'environment', returnDetailedScanResult: true, maxScansPerSecond: 8 },
      )
      try {
        await scanner.start()
      } catch {
        setError('Không mở được camera. Hãy cho phép app dùng camera trong Cài đặt, hoặc nhập mã 6 ký tự.')
      }
    })
    return () => {
      stopped = true
      scanner?.destroy()
    }
  }, [])

  return (
    <div className="scan" role="dialog" aria-label="Quét mã QR">
      <video ref={video} className="scan-video" playsInline muted />
      <div className="scan-frame" aria-hidden="true" />
      <p className="scan-hint">
        {error || (wrong ? 'Mã này không phải mã mời nhóm. Thử mã khác nhé.' : 'Đưa mã QR mời vào giữa khung')}
      </p>
      <div className="scan-actions">
        {onManual && <button type="button" className="scan-btn" onClick={onManual}>⌨️ Nhập mã</button>}
        <button type="button" className="scan-btn" onClick={onClose}>Đóng</button>
      </div>
    </div>
  )
}
