import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays, Check, ChevronDown, CirclePlus,
  Clock3, Edit3, Heart,
  LayoutGrid, Menu, Moon, Search, Sparkles,
  Sun, Trash2, X, LogOut
} from 'lucide-react'
import { SignIn, SignUp, useAuth, useUser } from '@clerk/clerk-react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'

const TASK_KEY = 'icecream-tasks'
const EMPTY_LIST_MIGRATION_KEY = 'icecream-empty-list-v1'
// Version the theme preference so the first load after this redesign starts in
// the reference Chocolate Fudge palette instead of an older saved pastel theme.
const THEME_KEY = 'icecream-theme-v2'
const APPEARANCE_KEY = 'icecream-appearance'
const AVATAR_KEY = 'icecream-avatar'

const themes = [
  ['strawberry', 'Strawberry Sundae'], ['chocolate', 'Chocolate Fudge'],
  ['mint', 'Mint Chip'], ['blueberry', 'Blueberry Swirl'],
  ['vanilla', 'Vanilla Caramel'], ['rainbow', 'Rainbow Sherbet'],
]

const avatars = [
  ['strawberry', 'Strawberry', '/avatars/strawberry.png'],
  ['chocolate', 'Chocolate', '/avatars/chocolate.png'],
  ['mint', 'Mint chip', '/avatars/mint.png'],
  ['caramel', 'Caramel', '/avatars/caramel.png'],
  ['blueberry', 'Blueberry', '/avatars/blueberry.png'],
  ['sundae', 'Sundae', '/avatars/sundae.png'],
  ['rainbow', 'Rainbow', '/avatars/rainbow.png'],
  ['ice-cream', 'Ice cream', '/avatars/ice-cream.png'],
]

function AvatarIcon({ value, size = 24, className = '', alt = '' }) {
  const match = avatars.find(([id]) => id === value) || avatars[0]
  return <img className={`avatar-art ${className}`.trim()} src={match[2]} alt={alt} aria-hidden={!alt} loading="lazy" decoding="async" style={size ? { width: size, height: size } : undefined} />
}

function themeAvatar(theme) {
  return theme === 'vanilla' ? 'caramel' : theme
}

function loadStored(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    if (!value) return fallback
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

function dueState(task) {
  if (!task.dueDate) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const date = new Date(`${task.dueDate}T00:00:00`)
  if (date < today && !task.completed) return 'overdue'
  if (date.getTime() === today.getTime() && !task.completed) return 'today'
  return null
}

function formatDue(date) {
  if (!date) return 'No date'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
    .format(new Date(`${date}T00:00:00`))
}

const authAppearance = {
  variables: {
    colorPrimary: '#d97591',
    colorText: '#51372f',
    colorTextSecondary: '#80665d',
    colorBackground: '#fffdfb',
    colorInputBackground: '#fff8f3',
    colorInputText: '#51372f',
    borderRadius: '14px',
    fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
  },
  layout: {
    socialButtonsPlacement: 'top',
    socialButtonsVariant: 'blockButton',
  },
}

function AuthLoading() {
  return <main className="auth-loading" role="status">Preparing your sweetest workspace…</main>
}

function App() {
  return (
    <Routes>
      <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
      <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
      <Route path="*" element={<ProtectedDashboard />} />
    </Routes>
  )
}

function ProtectedDashboard() {
  const { isLoaded, isSignedIn, userId } = useAuth()
  if (!isLoaded) return <AuthLoading />
  if (!isSignedIn || !userId) return <Navigate to="/sign-in" replace />
  return <Dashboard key={userId} userId={userId} />
}

function AuthPage({ mode }) {
  const { isLoaded, isSignedIn } = useAuth()
  if (!isLoaded) return <AuthLoading />
  if (isSignedIn) return <Navigate to="/" replace />

  const isSignIn = mode === 'sign-in'
  const AuthComponent = isSignIn ? SignIn : SignUp

  return (
    <main className="auth-page">
      <section className="auth-welcome">
        <Link className="auth-brand" to="/" aria-label="Chérie home">
          <span className="auth-brand-mark"><Heart size={20} fill="currentColor" /></span>
          <span>Chérie</span>
        </Link>
        <div className="auth-welcome-copy">
          <span className="auth-eyebrow">YOUR LITTLE DAILY RESET</span>
          <h1>A sweeter way to get things done.</h1>
          <p>One small step, one little treat, and a to-do list that feels like you.</p>
        </div>
        <div className="auth-character-wrap">
          <span className="auth-sparkle auth-sparkle-one">✦</span>
          <img src="/avatars/strawberry.png" alt="Strawberry dessert girl" />
          <span className="auth-sparkle auth-sparkle-two">♡</span>
        </div>
        <div className="auth-note"><Heart size={15} fill="currentColor" /> Your cozy corner for little wins</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-heading">
          <span className="auth-form-kicker">{isSignIn ? 'WELCOME BACK, SWEET FRIEND' : 'LET’S MAKE IT OFFICIAL'}</span>
          <h2>{isSignIn ? 'Sign in to your list' : 'Create your account'}</h2>
          <p>{isSignIn ? 'Pick up right where you left off.' : 'Your tasks and little wins, all in one place.'}</p>
        </div>
        <div className="auth-clerk-card">
          <AuthComponent
            routing="path"
            path={isSignIn ? '/sign-in' : '/sign-up'}
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            forceRedirectUrl="/"
            fallbackRedirectUrl="/"
            appearance={authAppearance}
          />
        </div>
        <p className="auth-privacy-note">Your list is private to your account on this browser.</p>
      </section>
    </main>
  )
}

function Dashboard({ userId }) {
  const [today] = useState(() => new Date())
  const { user } = useUser()
  const { signOut } = useAuth()
  const taskKey = `${TASK_KEY}:${userId}`
  const avatarKey = `${AVATAR_KEY}:${userId}`
  const [tasks, setTasks] = useState(() => {
    const migrationKey = `${EMPTY_LIST_MIGRATION_KEY}:${userId}`
    try {
      if (!localStorage.getItem(migrationKey)) {
        localStorage.removeItem(taskKey)
        localStorage.setItem(migrationKey, 'done')
        return []
      }
    } catch {
      return []
    }
    const stored = loadStored(taskKey, null)
    return Array.isArray(stored) ? stored : []
  })
  const [theme, setTheme] = useState(() => loadStored(THEME_KEY, 'chocolate'))
  const [appearance, setAppearance] = useState(() => loadStored(APPEARANCE_KEY, 'light'))
  const [avatar, setAvatar] = useState(() => loadStored(avatarKey, 'strawberry'))
  const [status, setStatus] = useState('All')
  const [priority, setPriority] = useState('All')
  const [search, setSearch] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => saveStored(taskKey, tasks), [taskKey, tasks])
  useEffect(() => saveStored(THEME_KEY, theme), [theme])
  useEffect(() => saveStored(APPEARANCE_KEY, appearance), [appearance])
  useEffect(() => saveStored(avatarKey, avatar), [avatarKey, avatar])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.appearance = appearance
  }, [theme, appearance])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const completed = tasks.filter((task) => task.completed).length
  const percentage = tasks.length ? Math.round((completed / tasks.length) * 100) : 0
  const displayName = user?.firstName || user?.username || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'friend'
  const hour = today.getHours()
  const greeting = hour < 12 ? 'Good morning!' : hour < 17 ? 'Good afternoon!' : 'Good evening!'

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase()
    return tasks
      .filter((task) => status === 'All' || (status === 'Pending' ? !task.completed : task.completed))
      .filter((task) => priority === 'All' || task.priority === priority)
      .filter((task) => !query || `${task.title} ${task.description || ''}`.toLowerCase().includes(query))
  }, [tasks, status, priority, search])

  function notify(message, tone = 'success') {
    setToast({ message, tone })
  }

  function toggleTask(id) {
    setTasks((current) => current.map((task) => {
      if (task.id !== id) return task
      const completedNow = !task.completed
      notify(completedNow ? 'Sweet! Task completed.' : 'Task moved back to pending.')
      return { ...task, completed: completedNow }
    }))
  }

  function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return
    setTasks((current) => current.filter((item) => item.id !== task.id))
    notify('Task deleted.')
  }

  function openEdit(task) {
    setEditing(task)
    setFormOpen(true)
  }

  function saveTask(values) {
    if (editing) {
      setTasks((current) => current.map((task) => task.id === editing.id ? { ...task, ...values } : task))
      notify('Task updated.')
    } else {
      setTasks((current) => [...current, {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        ...values,
        completed: false,
        createdAt: Date.now(),
      }])
      notify('A new task was added.')
    }
    setEditing(null)
    setFormOpen(false)
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark"><AvatarIcon value={themeAvatar(theme)} size={42} className="theme-avatar brand-character" /></span>
          <div><strong>To-Do List ♡</strong><small>MY SWEET LITTLE SPACE</small></div>
        </div>

        <nav className="side-nav" aria-label="Task navigation">
          {[
            ['All', 'All Tasks', LayoutGrid],
            ['Pending', 'Pending', Clock3],
            ['Completed', 'Completed', Check],
          ].map(([value, label, Icon]) => (
            <button key={value} className={status === value ? 'active' : ''} onClick={() => { setStatus(value); setSidebarOpen(false) }}>
              <Icon size={18} /><span>{label}</span>
              {value === 'All' && <b>{tasks.length}</b>}
              {value === 'Pending' && <b>{tasks.length - completed}</b>}
              {value === 'Completed' && <b>{completed}</b>}
            </button>
          ))}
        </nav>

        <div className="priority-legend">
          <h3>Priority</h3>
          {['High', 'Medium', 'Low'].map((item) => (
            <button key={item} className={priority === item ? 'selected' : ''} onClick={() => setPriority(priority === item ? 'All' : item)}>
              <span className={`priority-dot ${item.toLowerCase()}`} /> {item}
            </button>
          ))}
        </div>


        <div className="side-bottom">
          <button className="theme-button" onClick={() => setThemeOpen(!themeOpen)}>
            <span className="theme-swatch" /> Themes <ChevronDown size={16} />
          </button>
          {themeOpen && (
            <div className="theme-menu">
              {themes.map(([value, label]) => (
                <button key={value} className={theme === value ? 'selected' : ''} onClick={() => { setTheme(value); setThemeOpen(false) }}>
                  <span className={`mini-swatch ${value}`} /> {label}
                  {theme === value && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
          <button className="appearance-button" onClick={() => setAppearance(appearance === 'light' ? 'dark' : 'light')}>
            {appearance === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            {appearance === 'light' ? 'Dark mode' : 'Light mode'}
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="header">
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="greeting">
            <h1>{greeting} <Heart className="greeting-heart" aria-hidden="true" /></h1>
            <p>Let&apos;s make today productive <span>♡</span></p>
          </div>
          <div className="header-actions">
            <button className="date-pill"><CalendarDays size={17} /><span>{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(today)}</span></button>
            <button className="avatar" aria-label="Choose avatar" aria-expanded={avatarOpen} aria-controls="avatar-picker" onClick={() => setAvatarOpen(!avatarOpen)}><AvatarIcon value={avatar} size={25} /></button>
          </div>
          {avatarOpen && (
            <div className="avatar-picker" id="avatar-picker" role="dialog" aria-label="Choose your avatar">
              <div className="avatar-picker-heading"><strong>Choose your avatar</strong><span>{displayName}&apos;s little look</span></div>
              <div>{avatars.map(([id, label]) => <button key={id} aria-label={label} title={label} className={avatar === id ? 'selected' : ''} onClick={() => { setAvatar(id); setAvatarOpen(false) }}><AvatarIcon value={id} size={34} /></button>)}</div>
              <button className="avatar-signout" onClick={() => signOut({ redirectUrl: '/sign-in' })}><LogOut size={15} /> Sign out</button>
            </div>
          )}
        </header>

        <section className="content-grid">
          <div className="task-column">
            <div className="toolbar">
              <label className="search">
                <Search size={18} />
                <span className="sr-only">Search tasks</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks..." />
              </label>
              <button className="add-button" onClick={() => { setEditing(null); setFormOpen(true) }}><CirclePlus size={18} /> Add task</button>
            </div>

            <div className="filter-row" aria-label="Task filters">
              {['All', 'Pending', 'Completed'].map((item) => (
                <button key={item} className={status === item ? 'active' : ''} onClick={() => setStatus(item)}>{item}</button>
              ))}
              <select value={priority} onChange={(event) => setPriority(event.target.value)} aria-label="Filter by priority">
                <option value="All">All Priority</option><option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>

            <div className="task-list" aria-live="polite">
              {visibleTasks.map((task) => (
                <article className={`task-card ${task.completed ? 'completed' : ''}`} key={task.id}>
                  <button className={`check ${task.completed ? 'checked' : ''}`} aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => toggleTask(task.id)}>
                    {task.completed && <Check size={15} />}
                  </button>
                  <div className="task-copy">
                    <h2>{task.title}</h2>
                    {task.description && <p>{task.description}</p>}
                    <div className="task-meta">
                      <span className={`priority-badge ${task.priority.toLowerCase()}`}><span />{task.priority}</span>
                      {task.category && <span className="category">{task.category}</span>}
                      {task.dueDate && <span className={`due ${dueState(task) || ''}`}><CalendarDays size={13} />{dueState(task) === 'today' ? 'Today' : dueState(task) === 'overdue' ? `Overdue · ${formatDue(task.dueDate)}` : formatDue(task.dueDate)}</span>}
                    </div>
                  </div>
                  <div className="task-actions">
                    <button aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => openEdit(task)}><Edit3 size={16} /></button>
                    <button aria-label={`Delete ${task.title}`} title="Delete task" onClick={() => deleteTask(task)}><Trash2 size={16} /></button>
                  </div>
                </article>
              ))}
              {visibleTasks.length === 0 && (
                <div className="empty-state">
                  <AvatarIcon value={themeAvatar(theme)} size={92} className="theme-avatar empty-character" alt={search ? 'Ice-cream character' : 'Ice-cream character'} />
                  <h2>{search ? 'No sweet matches' : 'Your list is clear!'}</h2>
                  <p>{search ? 'Try another search or filter.' : 'Add a task when you are ready.'}</p>
                  <button onClick={() => { setSearch(''); setStatus('All'); setPriority('All'); setFormOpen(true) }}>Add a task</button>
                </div>
              )}
            </div>

          </div>

          <aside className="right-column">
            <section className="progress-card" aria-label={`${percentage}% of tasks completed`}>
              <div className="progress-ring" style={{ '--progress': `${percentage * 3.6}deg` }}><span>{percentage}%</span></div>
              <div className="progress-copy">
                <span>Sweet progress</span>
                <strong>{completed} of {tasks.length} tasks completed</strong>
                <div className="progress-track"><div style={{ width: `${percentage}%` }} /></div>
                <p>Little steps add up to lovely things.</p>
              </div>
              <AvatarIcon value={themeAvatar(theme)} size={48} className="theme-avatar progress-character" />
              <Sparkles className="progress-sparkle" size={17} aria-hidden="true" />
            </section>
            <section className="quote-card">
              <div className="quote-sparkles"><Sparkles size={15} /><Heart size={15} /></div>
              <AvatarIcon value={themeAvatar(theme)} size={null} className="theme-avatar quote-character" alt="Ice-cream character" />
              <blockquote>“One small treat at a time.”</blockquote>
              <p>You&apos;re doing wonderfully!</p>
            </section>
          </aside>
        </section>
      </main>

      {formOpen && (
        <TaskForm
          task={editing}
          onClose={() => { setFormOpen(false); setEditing(null) }}
          onSave={saveTask}
        />
      )}
      {toast && <div className={`toast ${toast.tone}`} role="status">{toast.message.includes('completed') && <AvatarIcon value={themeAvatar(theme)} size={30} className="theme-avatar toast-character" />}{toast.message}</div>}
    </div>
  )
}

function TaskForm({ task, onClose, onSave }) {
  const [values, setValues] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'Medium',
    dueDate: task?.dueDate || '',
    category: task?.category || '',
  })
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    if (!values.title.trim()) {
      setError('Please enter a task title.')
      return
    }
    if (values.dueDate) {
      const date = new Date(`${values.dueDate}T00:00:00`)
      if (Number.isNaN(date.getTime())) {
        setError('Please choose a valid due date.')
        return
      }
    }
    onSave({ ...values, title: values.title.trim(), description: values.description.trim(), category: values.category.trim() })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-form-title">
        <div className="modal-heading">
          <div className="modal-title">
            <div><span>Add / Edit Task</span><h2 id="task-form-title">{task ? 'Edit task' : 'Add a task'}</h2></div>
          </div>
          <button aria-label="Close task form" onClick={onClose}><X size={19} /></button>
        </div>
        <form onSubmit={submit}>
          <label>Task title<input autoFocus value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} placeholder="What needs to be done?" /></label>
          <fieldset className="priority-field">
            <legend>Priority</legend>
            <div className="priority-options">
              {['High', 'Medium', 'Low'].map((item) => <button type="button" key={item} className={`priority-choice ${item.toLowerCase()} ${values.priority === item ? 'selected' : ''}`} onClick={() => setValues({ ...values, priority: item })}><span />{item}</button>)}
            </div>
          </fieldset>
          <label className="due-date-field">Due Date<input type="date" value={values.dueDate} onChange={(event) => setValues({ ...values, dueDate: event.target.value })} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions"><button type="button" onClick={onClose}>Cancel</button><button type="submit">{task ? 'Save Changes' : 'Add task'}</button></div>
        </form>
      </div>
    </div>
  )
}

export default App
