// Hiệu ứng đang tải dùng chung cho cả app: ba chấm màu nảy lần lượt, chữ (nếu có) nhỏ bên dưới.
export default function Loader({ label, full }: { label?: string; full?: boolean }) {
  return (
    <div className={full ? 'loader full' : 'loader'} role="status" aria-label={label ?? 'Đang tải'}>
      <span className="loader-dots" aria-hidden="true"><i /><i /><i /></span>
      {label && <span className="loader-label">{label}</span>}
    </div>
  )
}
