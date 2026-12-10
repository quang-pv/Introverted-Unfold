// Tách chuỗi người dùng gõ/dán thành danh sách tên: xuống dòng, dấu phẩy, chấm phẩy đều được.
export function splitNames(text: string): string[] {
  return text.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean)
}

// Gộp tên mới vào danh sách cũ, bỏ tên trống và tên trùng (giữ thứ tự)
export function mergeNames(existing: string[], text: string): string[] {
  const out = [...existing]
  for (const n of splitNames(text)) if (!out.includes(n)) out.push(n)
  return out
}
