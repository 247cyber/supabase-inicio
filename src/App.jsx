import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'

const styles = {
  page: {
    minHeight: '100vh',
    background: '#0f0f14',
    color: '#e4e4e7',
    fontFamily: 'system-ui, sans-serif',
    display: 'flex',
    justifyContent: 'center',
    paddingTop: '40px',
    paddingBottom: '40px',
  },
  card: {
    width: '100%',
    maxWidth: '520px',
    background: '#1a1a22',
    border: '1px solid #2e2e38',
    borderRadius: '12px',
    padding: '28px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
  },
  title: {
    textAlign: 'center',
    margin: '0 0 20px 0',
    fontSize: '22px',
    fontWeight: 700,
  },
  error: {
    color: '#ff6b6b',
    background: '#3a1a1a',
    border: '1px solid #5c2323',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '14px',
    marginBottom: '16px',
    textAlign: 'center',
  },
  input: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #333340',
    background: '#25252f',
    color: '#e4e4e7',
    fontSize: '14px',
    outline: 'none',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  buttonRow: {
    display: 'flex',
    gap: '10px',
    marginTop: '6px',
  },
  btnPrimary: {
    flex: 1,
    padding: '10px',
    borderRadius: '8px',
    border: 'none',
    background: '#6366f1',
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
  },
  btnSecondary: {
    flex: 1,
    padding: '10px',
    borderRadius: '8px',
    border: '1px solid #6366f1',
    background: 'transparent',
    color: '#a5a6f6',
    fontWeight: 600,
    cursor: 'pointer',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '10px',
  },
  userLabel: {
    fontSize: '14px',
    color: '#a1a1aa',
  },
  logoutBtn: {
    padding: '6px 14px',
    borderRadius: '8px',
    border: '1px solid #444',
    background: 'transparent',
    color: '#e4e4e7',
    cursor: 'pointer',
    fontSize: '13px',
  },
  taskForm: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
  },
  addBtn: {
    padding: '10px 18px',
    borderRadius: '8px',
    border: 'none',
    background: '#22c55e',
    color: '#08260f',
    fontWeight: 700,
    cursor: 'pointer',
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  taskItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 14px',
    borderRadius: '8px',
    background: '#20202a',
    border: '1px solid #2c2c38',
  },
  taskText: {
    cursor: 'pointer',
    fontSize: '15px',
  },
  deleteBtn: {
    background: 'transparent',
    border: 'none',
    color: '#ff6b6b',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
  },
  empty: {
    textAlign: 'center',
    color: '#71717a',
    padding: '20px 0',
    fontSize: '14px',
  },
}

export default function App() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tasks, setTasks] = useState([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (!session) setTasks([])
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user) return

    const fetchTasks = async () => {
      setLoading(true)
      setErrorMessage('')

      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })

      if (error) setErrorMessage(error.message)
      else setTasks(data || [])
      setLoading(false)
    }

    fetchTasks()
  }, [session])

  const handleSignIn = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErrorMessage(error.message)
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) setErrorMessage(error.message)
    else alert('Usuario registrado con éxito. Ya puedes iniciar sesión.')
  }

  const createTask = async (e) => {
    e.preventDefault()
    if (!title.trim() || !session?.user) return

    const { data, error } = await supabase
      .from('tasks')
      .insert({ title: title.trim(), user_id: session.user.id })
      .select()
      .single()

    if (error) setErrorMessage(error.message)
    else if (data) {
      setTasks([data, ...tasks])
      setTitle('')
    }
  }

  const toggleTask = async (task) => {
    const { data, error } = await supabase
      .from('tasks')
      .update({ completed: !task.completed })
      .eq('id', task.id)
      .select()
      .single()

    if (error) setErrorMessage(error.message)
    else if (data) {
      setTasks(tasks.map((t) => (t.id === task.id ? data : t)))
    }
  }

  const deleteTask = async (taskId) => {
    const { error } = await supabase.from('tasks').delete().eq('id', taskId)
    if (error) setErrorMessage(error.message)
    else setTasks(tasks.filter((t) => t.id !== taskId))
  }

  if (!session) {
    return (
      <div style={styles.page}>
        <div style={{ ...styles.card, maxWidth: '420px' }}>
          <h2 style={styles.title}>Iniciar Sesión</h2>
          {errorMessage && <div style={styles.error}>{errorMessage}</div>}
          <form style={styles.form}>
            <input
              type="email"
              placeholder="Correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
            />
            <input
              type="password"
              placeholder="Contraseña (mínimo 6 caracteres)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
            />
            <div style={styles.buttonRow}>
              <button type="button" onClick={handleSignIn} style={styles.btnPrimary}>Ingresar</button>
              <button type="button" onClick={handleSignUp} style={styles.btnSecondary}>Registrarse</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={styles.userLabel}><strong style={{ color: '#e4e4e7' }}>Usuario:</strong> {session.user.email}</span>
          <button onClick={() => supabase.auth.signOut()} style={styles.logoutBtn}>Cerrar Sesión</button>
        </div>

        <div>
          <h2 style={{ ...styles.title, textAlign: 'left' }}>Mis Tareas</h2>
          {errorMessage && <div style={styles.error}>{errorMessage}</div>}

          <form onSubmit={createTask} style={styles.taskForm}>
            <input
              type="text"
              placeholder="Escribe una tarea..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ ...styles.input, flex: 1 }}
            />
            <button type="submit" style={styles.addBtn}>Agregar</button>
          </form>

          {loading ? (
            <p style={styles.empty}>Cargando tareas...</p>
          ) : tasks.length === 0 ? (
            <p style={styles.empty}>No tienes tareas todavía.</p>
          ) : (
            <ul style={styles.list}>
              {tasks.map((task) => (
                <li key={task.id} style={styles.taskItem}>
                  <span
                    onClick={() => toggleTask(task)}
                    style={{
                      ...styles.taskText,
                      textDecoration: task.completed ? 'line-through' : 'none',
                      color: task.completed ? '#71717a' : '#e4e4e7',
                    }}
                  >
                    {task.title}
                  </span>
                  <button onClick={() => deleteTask(task.id)} style={styles.deleteBtn}>Eliminar</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}