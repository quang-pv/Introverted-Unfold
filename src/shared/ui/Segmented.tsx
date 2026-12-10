// Nhóm nút chọn một trong vài lựa chọn (thay cho tab nhỏ hoặc radio)
export interface SegmentOption<T extends string> {
  value: T
  label: string
}

export default function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T
  options: SegmentOption<T>[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'seg on' : 'seg'}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
