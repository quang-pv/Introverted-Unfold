// F/O/R/D: Family, Occupation, Recreation, Dreams
export type Tag = 'F' | 'O' | 'R' | 'D'

export const TAG_LABEL: Record<Tag, string> = {
  F: 'Gia đình',
  O: 'Công việc',
  R: 'Sở thích',
  D: 'Ước mơ',
}

export interface Person {
  id?: number
  name: string
  relation: string // ví dụ: đồng nghiệp, bạn cũ
  metAt: string // gặp ở đâu / khi nào
  createdAt: number
}

export interface Note {
  id?: number
  personId: number
  tag: Tag
  text: string
  createdAt: number
}

export interface FollowUp {
  id?: number
  personId: number
  text: string
  done: boolean
  createdAt: number
}

export interface Meeting {
  id?: number
  personId: number
  date: number
  followUpCount: number // số câu hỏi nối tiếp đã hỏi
  feeling: 1 | 2 | 3 | 4 | 5
  positiveSigns: string[]
  rulesChecked: number[]
}

export type Sensitivity = 'safe' | 'careful' // 🟢 / 🟡

export interface Question {
  id?: number
  text: string
  situation: string // khoá tình huống
  sensitivity: Sensitivity
  rating?: 'good' | 'awkward'
  custom?: boolean
}

// Một lần được cộng điểm. Điểm, cấp, chuỗi tuần và huy hiệu đều tính ra từ bảng này.
export interface GameEvent {
  id?: number
  type: string
  xp: number
  at: number
  key?: string // nếu có: chỉ cộng một lần cho mỗi key
}

export interface Rule {
  id: number
  title: string
  do: string
  avoid: string
  why: string
}
