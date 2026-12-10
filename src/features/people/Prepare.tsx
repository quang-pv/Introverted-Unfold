import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/core/db'
import { XP, award, dayKey, toggleFollowUp } from '@/core/progress'
import Hint from '@/shared/ui/Hint'
import { QUESTION_HINTS } from '@/core/questionHints'
import { FOCUS_RULE_ID, FOLLOW_UP_STARTERS, RULES, SITUATIONS } from '@/core/seed'
import { TAG_LABEL, type Person, type Question, type Tag } from '@/core/types'

const TAGS: Tag[] = ['F', 'O', 'R', 'D']
const OPENER_COUNT = 3

// Gợi ý chủ đề cho phần F/O/R/D còn trống
const TAG_PROMPT: Record<Tag, string> = {
  F: 'Dạo này gia đình bạn thế nào? (nếu đã đủ quen)',
  O: 'Dạo này công việc của bạn có gì mới không?',
  R: 'Cuối tuần bạn hay làm gì?',
  D: 'Có điều gì bạn đang mong chờ hoặc muốn thử không?',
}

// Đoán tình huống từ ô "Quan hệ" để chọn sẵn bộ câu hỏi
function guessSituation(person: Person, knownBefore: boolean): string {
  const r = `${person.relation} ${person.metAt}`.toLowerCase()
  if (/đồng nghiệp|công ty|team|sếp/.test(r)) return 'colleague'
  if (/bạn cũ|lớp|trường|họp lớp/.test(r)) return 'reunion'
  if (/gym|clb|câu lạc bộ|khoá học|khóa học|lớp học|nhóm/.test(r)) return 'community'
  if (knownBefore) return 'acquaintance'
  return 'party'
}

// Chọn câu mở lời: bỏ câu "nghe gượng", ưu tiên câu "dùng tốt",
// chỉ thêm câu 🟡 khi đã biết khá nhiều về người này.
function pickOpeners(all: Question[], allowCareful: boolean, seed: number): Question[] {
  const usable = all.filter((q) => q.rating !== 'awkward' && (allowCareful || q.sensitivity === 'safe'))
  const score = (q: Question, i: number) =>
    (q.rating === 'good' ? 0 : 1) + (((i + 1) * 9301 + seed * 49297) % 233280) / 233280
  return usable
    .map((q, i) => ({ q, s: score(q, i) }))
    .sort((a, b) => a.s - b.s)
    .slice(0, OPENER_COUNT)
    .map((x) => x.q)
}

function daysAgo(ts: number): string {
  const d = Math.floor((Date.now() - ts) / 86_400_000)
  if (d <= 0) return 'hôm nay'
  if (d === 1) return 'hôm qua'
  return `${d} ngày trước`
}

export default function Prepare({ personId, onBack }: { personId: number; onBack: () => void }) {
  const person = useLiveQuery(() => db.people.get(personId), [personId])
  const notes = useLiveQuery(() => db.notes.where('personId').equals(personId).toArray(), [personId])
  const followUps = useLiveQuery(
    () => db.followUps.where('personId').equals(personId).filter((f) => !f.done).toArray(),
    [personId],
  )
  const lastMeeting = useLiveQuery(
    () => db.meetings.where('personId').equals(personId).reverse().sortBy('date').then((m) => m[0] ?? null),
    [personId],
  )

  // Mỗi người, mỗi ngày được cộng điểm chuẩn bị một lần
  useEffect(() => {
    award('prepare', XP.prepare, 'Chuẩn bị trước khi gặp', `prepare:${personId}:${dayKey()}`)
  }, [personId])

  const [situation, setSituation] = useState<string | null>(null)
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1000))

  const knownBefore = (notes?.length ?? 0) > 0 || !!lastMeeting
  const sit = situation ?? (person ? guessSituation(person, knownBefore) : 'party')

  const questions = useLiveQuery(() => db.questions.where('situation').equals(sit).toArray(), [sit])
  const allowCareful = (notes?.length ?? 0) >= 3 || !!lastMeeting
  const openers = useMemo(
    () => (questions ? pickOpeners(questions, allowCareful, seed) : []),
    [questions, allowCareful, seed],
  )

  const byTag = useMemo(() => {
    const m: Record<Tag, string[]> = { F: [], O: [], R: [], D: [] }
    for (const n of [...(notes ?? [])].sort((a, b) => b.createdAt - a.createdAt)) m[n.tag].push(n.text)
    return m
  }, [notes])
  const missingTags = TAGS.filter((t) => byTag[t].length === 0)

  const focus = RULES.find((r) => r.id === FOCUS_RULE_ID)

  if (!person) return null

  const firstFollowUp = followUps?.[0]
  const firstNote = TAGS.map((t) => byTag[t][0]).find(Boolean)

  return (
    <section>
      <button className="link" onClick={onBack}>← {person.name}</button>
      <h2>Chuẩn bị gặp {person.name}</h2>
      <p className="muted">
        {lastMeeting ? `Lần gặp trước: ${daysAgo(lastMeeting.date)}.` : 'Chưa ghi lại buổi gặp nào.'} Đọc lướt
        trong một phút, không cần học thuộc.
      </p>

      <div className="card focus">
        <b>Nhớ 3 điều này là đủ</b>
        <ol className="summary">
          {firstFollowUp ? (
            <li>Hỏi lại: {firstFollowUp.text}</li>
          ) : firstNote ? (
            <li>Nhắc lại điều họ từng kể: {firstNote}</li>
          ) : (
            <li>Mở lời: {openers[0]?.text ?? 'Dạo này bạn thế nào?'}</li>
          )}
          <li>Sau khi họ trả lời, hỏi thêm: "{FOLLOW_UP_STARTERS[seed % FOLLOW_UP_STARTERS.length]}"</li>
          {focus && <li>{focus.title}</li>}
        </ol>
      </div>

      {followUps && followUps.length > 0 && (
        <>
          <h3>Cần hỏi lại</h3>
          <ul className="list">
            {followUps.map((f) => (
              <li key={f.id}>
                <label className="row">
                  <input type="checkbox" onChange={() => toggleFollowUp(f.id!, true)} />
                  <span>{f.text}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="muted">Đánh dấu khi đã hỏi xong.</p>
        </>
      )}

      <h3>Bạn đã biết gì về {person.name}</h3>
      {TAGS.filter((t) => byTag[t].length > 0).map((t) => (
        <p key={t} className="note">
          <span className="tag">{TAG_LABEL[t]}</span> {byTag[t].slice(0, 3).join(' · ')}
        </p>
      ))}
      {missingTags.length > 0 && (
        <div className="card">
          <b>Chưa biết gì về: {missingTags.map((t) => TAG_LABEL[t]).join(', ')}</b>
          <p className="muted">Có thể thử hỏi nhẹ:</p>
          <ul className="list">
            {missingTags.slice(0, 2).map((t) => (
              <li key={t} className="note">{TAG_PROMPT[t]}</li>
            ))}
          </ul>
        </div>
      )}

      <h3>Câu mở lời</h3>
      <div className="tags">
        {Object.entries(SITUATIONS).map(([key, label]) => (
          <button key={key} className={key === sit ? 'chip on' : 'chip'} onClick={() => setSituation(key)}>
            {label}
          </button>
        ))}
      </div>
      <ul className="list">
        {openers.map((q) => (
          <li key={q.id} className="note">
            {q.sensitivity === 'safe' ? '🟢' : '🟡'} {q.text}
            <Hint hint={QUESTION_HINTS[q.text]} />
          </li>
        ))}
      </ul>
      <button className="chip swap" onClick={() => setSeed((s) => s + 1)}>Đổi câu khác</button>

      <h3>Khi câu chuyện chững lại</h3>
      <div className="tags">
        {FOLLOW_UP_STARTERS.map((s) => (
          <span key={s} className="pill">{s}</span>
        ))}
      </div>

      {focus && (
        <>
          <h3>Quy tắc tuần này</h3>
          <div className="card">
            <b>{focus.title}</b>
            <p>{focus.do}</p>
          </div>
        </>
      )}
    </section>
  )
}
