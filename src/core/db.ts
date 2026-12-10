import Dexie, { type EntityTable } from 'dexie'
import type { FollowUp, GameEvent, Meeting, Note, Person, Question } from './types'
import { SEED_QUESTIONS } from './seed'

class AppDB extends Dexie {
  people!: EntityTable<Person, 'id'>
  notes!: EntityTable<Note, 'id'>
  followUps!: EntityTable<FollowUp, 'id'>
  meetings!: EntityTable<Meeting, 'id'>
  questions!: EntityTable<Question, 'id'>
  events!: EntityTable<GameEvent, 'id'>

  constructor() {
    super('noi-chuyen')
    this.version(1).stores({
      people: '++id, name',
      notes: '++id, personId, tag',
      followUps: '++id, personId, done',
      meetings: '++id, personId, date',
      questions: '++id, situation, sensitivity',
    })
    this.version(2).stores({
      events: '++id, type, at, key',
    })
  }
}

export const db = new AppDB()

// Nạp 40 câu hỏi gốc ở lần chạy đầu tiên
export async function seedIfEmpty() {
  const count = await db.questions.count()
  if (count === 0) await db.questions.bulkAdd(SEED_QUESTIONS)
}
