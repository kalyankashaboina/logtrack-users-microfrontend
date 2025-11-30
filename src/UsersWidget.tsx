import  { useEffect, useMemo, useState } from 'react'
import type { User } from './types'
import styles from './UsersWidget.module.scss'
import { userService, subscribe } from './lib/userService'
import UserForm from './UserForm'

type Props = { title?: string }

export default function UsersWidget({ title }: Props) {
  const [users, setUsers] = useState<User[]>([])
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<User | null>(null)
  const [adding, setAdding] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    userService.seedIfEmpty()
    load()

    const un = subscribe(event => {
      setUsers(prev => {
        switch (event.type) {
          case 'USER_CREATED':
            return [event.payload, ...prev]
          case 'USER_UPDATED':
            return prev.map(u => (u.id === event.payload.id ? event.payload : u))
          case 'USER_DELETED':
            return prev.filter(u => u.id !== event.payload.id)
          case 'USERS_BULK_DELETED':
            return prev.filter(u => !event.payload.ids.includes(u.id))
          case 'USERS_IMPORTED':
          case 'USERS_UPDATED':
            // bulk changes: reload
            void load()
            return prev
          default:
            return prev
        }
      })
    })

    // ensure cleanup returns void (not boolean)
    return () => { un() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function load() {
    setLoading(true)
    const list = await userService.list()
    setUsers(list)
    setLoading(false)
  }

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return users
    return users.filter(u => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t))
  }, [users, q])

  // CREATE (optimistic)
  async function handleCreate(payload: Omit<User, 'id'>) {
    const tmpId = Date.now()
    const optimistic: User = { id: tmpId, ...payload }
    setUsers(prev => [optimistic, ...prev])
    setAdding(false)

    try {
      const finalUser = await userService.create(payload)
      setUsers(prev => prev.map(u => (u.id === tmpId ? finalUser : u)))
    } catch (err) {
      setUsers(prev => prev.filter(u => u.id !== tmpId))
      // show minimal feedback — replace with toast if desired
      alert('Failed to create user (rolled back)')
    }
  }

  // UPDATE (optimistic + rollback)
  async function handleUpdate(id: number, patch: Partial<User>) {
    const prev = users
    setUsers(curr => curr.map(u => (u.id === id ? { ...u, ...patch } : u)))
    setEditing(null)

    try {
      await userService.update(id, patch)
    } catch {
      setUsers(prev)
      alert('Update failed — changes rolled back')
    }
  }

  // DELETE (optimistic + rollback)
  async function handleDelete(id: number) {
    if (!confirm('Delete this user?')) return
    const prev = users
    setUsers(curr => curr.filter(u => u.id !== id))

    try {
      await userService.remove(id)
    } catch {
      setUsers(prev)
      alert('Delete failed — restored user')
    }
  }

  return (
    <div className={styles.cardFull}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title ?? 'Users'}</h3>

        <div className={styles.controls}>
          <input
            className={styles.search}
            placeholder="Search users..."
            value={q}
            onChange={e => setQ(e.target.value)}
            aria-label="Search users"
          />
          <button
            className={`${styles.button} ${styles.btnPrimary}`}
            onClick={() => setAdding(true)}
            aria-label="Add user"
          >
            Add
          </button>
        </div>
      </div>

      {loading && <div className={styles.empty}>Loading users…</div>}
      {!loading && filtered.length === 0 && <div className={styles.empty}>No users found.</div>}

      {/* Full-width table-like list */}
      {!loading && filtered.length > 0 && (
        <div className={styles.tableWrap}>
          <div className={styles.tableHeader}>
            <div className={styles.colNameHeader}>Name / Email</div>
            <div className={styles.colRoleHeader}>Role</div>
            <div className={styles.colActionsHeader}>Actions</div>
          </div>

          {filtered.map(u => (
            <div key={u.id} className={styles.row}>
              <div className={styles.col}>
                <div className={styles.userName}>{u.name}</div>
                <div className={styles.userEmail}>{u.email}</div>
              </div>

              <div className={styles.roleCol}>{u.role}</div>

              <div className={styles.actions}>
                <button
                  className={styles.button}
                  onClick={() => setEditing(u)}
                  aria-label={`Edit ${u.name}`}
                >
                  Edit
                </button>
                <button
                  className={`${styles.button} ${styles.btnDanger}`}
                  onClick={() => handleDelete(u.id)}
                  aria-label={`Delete ${u.name}`}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add inline form */}
      {adding && (
        <div className={styles.formSection}>
          <h4 className={styles.formTitle}>Add user</h4>
          <UserForm onCancel={() => setAdding(false)} onSave={handleCreate} />
        </div>
      )}

      {/* Edit inline form */}
      {editing && (
        <div className={styles.formSection}>
          <h4 className={styles.formTitle}>Edit user</h4>
          <UserForm
            initial={editing}
            onCancel={() => setEditing(null)}
            onSave={payload => handleUpdate(editing.id, payload)}
          />
        </div>
      )}
    </div>
  )
}
