import { useState } from 'react'
import './people.css'
import { useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/core/db'
import { TAG_LABEL, type Tag } from '@/core/types'
import Prepare from './Prepare'
import { XP, award, toggleFollowUp } from '@/core/progress'

const TAGS: Tag[] = ['F', 'O', 'R', 'D']

// /people mở danh sách, /people/12 mở thẳng một người (ví dụ từ màn Hôm nay)
export default function PeoplePage() {
  const id = Number(useParams()['*'])
  const initial = Number.isInteger(id) && id > 0 ? id : null
  return <People key={initial ?? 'list'} initialSelected={initial} />
}

function People({ initialSelected }: { initialSelected: number | null }) {
  const [selected, setSelected] = useState<number | null>(initialSelected)
  const [preparing, setPreparing] = useState(false)
  const people = useLiveQuery(() => db.people.orderBy('name').toArray(), [])

  if (selected !== null && preparing) {
    return <Prepare personId={selected} onBack={() => setPreparing(false)} />
  }

  if (selected !== null) {
    return (
      <PersonDetail id={selected} onBack={() => setSelected(null)} onPrepare={() => setPreparing(true)} />
    )
  }

  return (
    <section>
      <AddPerson onAdded={setSelected} />
      {people && people.length === 0 && (
        <p className="muted">Chưa có ai. Thêm người đầu tiên bạn muốn nhớ.</p>
      )}
      <ul className="list">
        {people?.map((p) => (
          <li key={p.id}>
            <button className="row" onClick={() => setSelected(p.id!)}>
              <strong>{p.name}</strong>
              <span className="muted">{[p.relation, p.metAt].filter(Boolean).join(' · ')}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function AddPerson({ onAdded }: { onAdded: (id: number) => void }) {
  const [name, setName] = useState('')
  const [relation, setRelation] = useState('')
  const [metAt, setMetAt] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const id = (await db.people.add({
      name: name.trim(),
      relation: relation.trim(),
      metAt: metAt.trim(),
      createdAt: Date.now(),
    })) as number
    award('addPerson', XP.addPerson, 'Thêm người mới')
    setName('')
    setRelation('')
    setMetAt('')
    onAdded(id)
  }

  return (
    <form className="card" onSubmit={submit}>
      <input placeholder="Tên" value={name} onChange={(e) => setName(e.target.value)} />
      <input
        placeholder="Quan hệ (đồng nghiệp, bạn cũ...)"
        value={relation}
        onChange={(e) => setRelation(e.target.value)}
      />
      <input
        placeholder="Gặp ở đâu, khi nào"
        value={metAt}
        onChange={(e) => setMetAt(e.target.value)}
      />
      <button type="submit">Thêm người</button>
    </form>
  )
}

function PersonDetail({ id, onBack, onPrepare }: { id: number; onBack: () => void; onPrepare: () => void }) {
  const person = useLiveQuery(() => db.people.get(id), [id])
  const notes = useLiveQuery(() => db.notes.where('personId').equals(id).reverse().sortBy('createdAt'), [id])
  const followUps = useLiveQuery(() => db.followUps.where('personId').equals(id).toArray(), [id])

  const [tag, setTag] = useState<Tag>('F')
  const [noteText, setNoteText] = useState('')
  const [fuText, setFuText] = useState('')

  if (!person) return null

  async function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!noteText.trim()) return
    await db.notes.add({ personId: id, tag, text: noteText.trim(), createdAt: Date.now() })
    award('note', XP.note, 'Ghi nhớ một điều')
    setNoteText('')
  }

  async function addFollowUp(e: React.FormEvent) {
    e.preventDefault()
    if (!fuText.trim()) return
    await db.followUps.add({ personId: id, text: fuText.trim(), done: false, createdAt: Date.now() })
    award('followUpAdd', XP.followUpAdd, 'Hẹn hỏi lại')
    setFuText('')
  }

  async function removePerson() {
    if (!confirm(`Xoá ${person!.name} và mọi ghi chú? Không thể hoàn tác.`)) return
    await db.transaction('rw', db.people, db.notes, db.followUps, db.meetings, async () => {
      await db.notes.where('personId').equals(id).delete()
      await db.followUps.where('personId').equals(id).delete()
      await db.meetings.where('personId').equals(id).delete()
      await db.people.delete(id)
    })
    onBack()
  }

  return (
    <section>
      <button className="link" onClick={onBack}>← Danh sách</button>
      <h2>{person.name}</h2>
      <p className="muted">{[person.relation, person.metAt].filter(Boolean).join(' · ')}</p>
      <button className="big" onClick={onPrepare}>🗓️ Chuẩn bị gặp {person.name}</button>

      <h3>Cần hỏi lại lần sau</h3>
      <ul className="list">
        {followUps?.map((f) => (
          <li key={f.id}>
            <label className={f.done ? 'row done' : 'row'}>
              <input
                type="checkbox"
                checked={f.done}
                onChange={() => toggleFollowUp(f.id!, !f.done)}
              />
              <span>{f.text}</span>
            </label>
          </li>
        ))}
      </ul>
      <form className="inline" onSubmit={addFollowUp}>
        <input
          placeholder="Ví dụ: sắp chuyển nhà, hỏi xem xong chưa"
          value={fuText}
          onChange={(e) => setFuText(e.target.value)}
        />
        <button type="submit">Thêm</button>
      </form>

      <h3>Họ đã kể gì</h3>
      <ul className="list">
        {notes?.map((n) => (
          <li key={n.id} className="note">
            <span className="tag">{TAG_LABEL[n.tag]}</span> {n.text}
          </li>
        ))}
      </ul>
      <form className="card" onSubmit={addNote}>
        <div className="tags">
          {TAGS.map((t) => (
            <button
              type="button"
              key={t}
              className={t === tag ? 'chip on' : 'chip'}
              onClick={() => setTag(t)}
            >
              {TAG_LABEL[t]}
            </button>
          ))}
        </div>
        <input
          placeholder="Họ vừa kể điều gì?"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
        />
        <button type="submit">Lưu ghi chú</button>
      </form>

      <button className="danger" onClick={removePerson}>Xoá người này</button>
    </section>
  )
}
