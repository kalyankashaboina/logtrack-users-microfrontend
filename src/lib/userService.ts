// remote/src/lib/userService.ts
import type { User } from '../types'
import { createBus } from '../bus'

const STORAGE_KEY = 'mfe_users_v1'
const bus = createBus()

// small switches
// const DEBUG = false
const DEFAULT_DELAY_MS = 80
const FAILURE_RATE = 0.15 
let idCounter = 0
const delay = (ms = DEFAULT_DELAY_MS) => new Promise(r => setTimeout(r, ms))

// function dlog(...a: any[]) {
//   if (DEBUG) console.log('[userService]', ...a)
// }

function nextId() {
  idCounter = (idCounter + 1) % 9999
  return Number(Date.now().toString() + idCounter.toString().padStart(4, '0'))
}

// -----------------------------------------
// BASIC STORAGE
// -----------------------------------------

function readAll(): User[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function writeAll(u: User[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
  bus.postMessage({ type: 'USERS_UPDATED', payload: { count: u.length, ts: Date.now() } })
}

// random failure generator (for rollback)
function maybeFail() {
  if (Math.random() < FAILURE_RATE) throw new Error('Simulated failure')
}

// -----------------------------------------
// Subscribe helper
// -----------------------------------------
type UserEvent =
  | { type: 'USER_CREATED', payload: User }
  | { type: 'USER_UPDATED', payload: User }
  | { type: 'USER_DELETED', payload: { id: number } }
  | { type: 'USERS_UPDATED', payload: { count: number } }
  | { type: 'USERS_IMPORTED', payload: { count: number } }
  | { type: 'USERS_BULK_DELETED', payload: { ids: number[], removedCount: number } }

export type UserServiceSubscriber = (ev: UserEvent) => void

const subscribers = new Set<UserServiceSubscriber>()

export function subscribe(cb: UserServiceSubscriber) {
  subscribers.add(cb)
  return () => subscribers.delete(cb)
}

function emit(event: UserEvent) {
  for (const fn of subscribers) fn(event)
}

// -----------------------------------------
// Main API
// -----------------------------------------

export const userService = {
  async list() {
    await delay()
    return readAll()
  },

  async get(id: number) {
    await delay()
    return readAll().find(u => u.id === id) ?? null
  },

  async create(input: Omit<User, 'id'>) {
    await delay()

    const users = readAll()
    const id = nextId()
    const user: User = { id, ...input }

    // simulate failure possibility
    maybeFail()

    users.unshift(user)
    writeAll(users)

    bus.postMessage({ type: 'USER_CREATED', payload: user })
    emit({ type: 'USER_CREATED', payload: user })

    return user
  },

  async update(id: number, patch: Partial<User>) {
    await delay()

    const users = readAll()
    const idx = users.findIndex(u => u.id === id)
    if (idx === -1) return null

    const updated = { ...users[idx], ...patch }

    maybeFail() // sim failure

    users[idx] = updated
    writeAll(users)

    bus.postMessage({ type: 'USER_UPDATED', payload: updated })
    emit({ type: 'USER_UPDATED', payload: updated })

    return updated
  },

  async remove(id: number) {
    await delay()
    const users = readAll().filter(u => u.id !== id)

    maybeFail()

    writeAll(users)

    bus.postMessage({ type: 'USER_DELETED', payload: { id } })
    emit({ type: 'USER_DELETED', payload: { id } })

    return true
  },

  async bulkRemove(ids: number[]) {
    await delay()

    const users = readAll()
    const before = users.length
    const filtered = users.filter(u => !ids.includes(u.id))

    maybeFail()

    writeAll(filtered)
    const removedCount = before - filtered.length

    bus.postMessage({ type: 'USERS_BULK_DELETED', payload: { ids, removedCount } })
    emit({ type: 'USERS_BULK_DELETED', payload: { ids, removedCount } })

    return removedCount
  },

  async importJson(input: string | User[]) {
    await delay()
    const parsed = typeof input === 'string' ? JSON.parse(input) : input

    maybeFail()

    writeAll(parsed)
    bus.postMessage({ type: 'USERS_IMPORTED', payload: { count: parsed.length } })
    emit({ type: 'USERS_IMPORTED', payload: { count: parsed.length } })

    return parsed
  },

  exportJson() {
    return JSON.stringify(readAll(), null, 2)
  },

  seedIfEmpty(): User[] {
    const existing = readAll()
    if (existing.length > 0) return existing

    const sample: User[] = [
      { id: 1, name: 'Alice Johnson', email: 'alice@example.com', role: 'admin' },
      { id: 2, name: 'Bob Smith', email: 'bob@example.com', role: 'user' },
      { id: 3, name: 'Cathy Nguyen', email: 'cathy@example.com', role: 'user' }
    ]

    writeAll(sample)
    emit({ type: 'USERS_UPDATED', payload: { count: sample.length } })
    return sample
  },

  subscribe, // expose subscribe helper

  /**
   * Optimistic mutation helpers
   */
  optimistic: {
    /**
     * Apply update locally, rollback if API fails
     */
    async update(
      id: number,
      patch: Partial<User>,
      options?: {
        applyLocal?: (draft: User[]) => void
        onCommit?: (u: User) => void
        onRollback?: (err: any, previous: User[]) => void
      }
    ) {
      const previous = readAll()
      const draft = [...previous]

      const idx = draft.findIndex(u => u.id === id)
      if (idx === -1) return

      // apply optimistic change
      draft[idx] = { ...draft[idx], ...patch }
      writeAll(draft)
      options?.applyLocal?.(draft)

      try {
        const committed = await userService.update(id, patch)
        if (committed) options?.onCommit?.(committed)
      } catch (err) {
        // rollback
        writeAll(previous)
        options?.onRollback?.(err, previous)
      }
    }
  }
}

export default userService
