import { describe, expect, it } from 'vitest'
import { buildXlsx, crc32 } from './xlsx'

describe('xlsx', () => {
  it('crc32 khớp giá trị chuẩn', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
  it('tạo file zip có đủ phần và giữ tiếng Việt', () => {
    const bytes = buildXlsx([{ name: 'Tổng hợp', rows: [['Tên', 'Tiền'], ['Bình <&>', 50000]], bold: [0] }])
    const dv = new DataView(bytes.buffer)
    expect(dv.getUint32(0, true)).toBe(0x04034b50)
    expect(dv.getUint32(bytes.length - 22, true)).toBe(0x06054b50)
    expect(dv.getUint16(bytes.length - 12, true)).toBe(6) // 5 file chung + 1 trang tính
    const text = new TextDecoder().decode(bytes)
    expect(text).toContain('xl/worksheets/sheet1.xml')
    expect(text).toContain('Bình &lt;&amp;&gt;')
    expect(text).toContain('<v>50000</v>')
    expect(text).toContain('name="Tổng hợp"')
  })
})
