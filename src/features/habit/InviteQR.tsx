import { useMemo } from 'react'
import qrcode from 'qrcode-generator'
import { inviteLink } from './api'

// Mã QR của link mời: người khác mở camera (hoặc nút "Quét mã QR" trong app) là vào nhóm.
// Vẽ bằng SVG từ ma trận điểm, không cần ảnh hay mạng.
export default function InviteQR({ code, size = 200 }: { code: string; size?: number }) {
  const { n, path } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(inviteLink(code))
    qr.make()
    const n = qr.getModuleCount()
    let path = ''
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`
    }
    return { n, path }
  }, [code])

  return (
    <svg
      className="invite-qr"
      viewBox={`-2 -2 ${n + 4} ${n + 4}`}
      width={size}
      height={size}
      role="img"
      aria-label={`Mã QR vào nhóm, mã ${code}`}
      shapeRendering="crispEdges"
    >
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <path d={path} fill="#1f2430" />
    </svg>
  )
}
