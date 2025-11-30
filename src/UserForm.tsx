import { useState, useMemo } from 'react'
import styles from './UsersWidget.module.scss'
import type { User } from './types'

type Props = {
  initial?: Partial<User>
  onCancel?: () => void
  onSave: (payload: Omit<User, 'id'>) => void
}

export default function UserForm({ initial, onCancel, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [role, setRole] = useState<User['role']>(initial?.role ?? 'user')

  const valid = name.trim().length > 1 && email.includes('@')
  const showNameError = name.trim().length < 2
  const showEmailError = !email.includes('@')

  const initials = useMemo(() => {
    if (!name) return '?'
    return name
      .split(' ')
      .map(w => w[0]?.toUpperCase())
      .join('')
      .slice(0, 2)
  }, [name])

  return (
    <div className={styles.formCard}>
      <div className={styles.formGrid}>
        
        {/* Avatar Column */}
        <div className={styles.avatarCol}>
          <div className={styles.avatarPlaceholder}>{initials}</div>
          <div className={styles.avatarHelp}>Avatar preview</div>
        </div>

        {/* Fields Column */}
        <div className={styles.fieldsCol}>

          {/* NAME */}
          <label className={styles.label}>Full name</label>
          <input
            className={`${styles.input} ${showNameError ? styles.inputError : ''}`}
            placeholder="Enter full name"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          {showNameError && <div className={styles.fieldError}>Name must be at least 2 characters</div>}

          {/* EMAIL */}
          <label className={styles.label}>Email</label>
          <input
            className={`${styles.input} ${showEmailError ? styles.inputError : ''}`}
            placeholder="Enter email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          {showEmailError && <div className={styles.fieldError}>Please enter a valid email</div>}

          {/* ROLE */}
          <label className={styles.label}>Role</label>
          <select
            className={styles.select}
            value={role}
            onChange={e => setRole(e.target.value as User['role'])}
          >
            <option value="user">User</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>

        </div>
      </div>

      {/* Actions */}
      <div className={styles.formActions}>
        <div className={styles.actionLeft}>
          <button
            className={`${styles.button} ${styles.btnPrimary}`}
            disabled={!valid}
            onClick={() => onSave({ name: name.trim(), email: email.trim(), role })}
          >
            Save
          </button>

          <button className={styles.button} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
