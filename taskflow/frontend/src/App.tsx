import { useEffect, useState, FormEvent } from "react";
import { api, Task, Notification, AuthResult } from "./api";

type Session = { token: string; userId: string; email: string };

const SESSION_KEY = "taskflow.session";

function loadSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null) {
  if (session) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());

  if (!session) {
    return <AuthScreen onAuthed={setSession} />;
  }

  return <Dashboard session={session} onLogout={() => { saveSession(null); setSession(null); }} />;
}

function AuthScreen({ onAuthed }: { onAuthed: (s: Session) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result: AuthResult =
        mode === "login" ? await api.login(email, password) : await api.register(email, password);
      const session = { token: result.token, userId: result.user.id, email: result.user.email };
      saveSession(session);
      onAuthed(session);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">TaskFlow</span>
        </div>
        <p className="auth-tagline">
          Tasks move through one channel: open, then done. Nothing sits still.
        </p>

        <div className="auth-tabs">
          <button
            className={mode === "login" ? "tab active" : "tab"}
            onClick={() => setMode("login")}
            type="button"
          >
            Log in
          </button>
          <button
            className={mode === "register" ? "tab active" : "tab"}
            onClick={() => setMode("register")}
            type="button"
          >
            Create account
          </button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label>
            Email
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@work.dev"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
              minLength={6}
            />
          </label>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? "Working..." : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Dashboard({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const [tasksRes, notifsRes] = await Promise.all([
        api.listTasks(session.token),
        api.listNotifications(session.userId).catch(() => ({ notifications: [] })),
      ]);
      setTasks(tasksRes.tasks);
      setNotifications(notifsRes.notifications);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addTask(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    try {
      await api.createTask(session.token, title.trim(), description.trim());
      setTitle("");
      setDescription("");
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function complete(id: string) {
    setError(null);
    try {
      await api.completeTask(session.token, id);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await api.deleteTask(session.token, id);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const openTasks = tasks.filter((t) => t.status === "open");
  const doneTasks = tasks.filter((t) => t.status === "completed");
  const progress = tasks.length === 0 ? 0 : Math.round((doneTasks.length / tasks.length) * 100);

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">TaskFlow</span>
        </div>
        <div className="topbar-right">
          <span className="user-email">{session.email}</span>
          <button className="ghost-btn" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="flow-rail" role="presentation">
        <div className="flow-rail-fill" style={{ width: `${progress}%` }} />
        <span className="flow-rail-label">{progress}% flowed to done</span>
      </div>

      <main className="content">
        <section className="panel">
          <h2>New task</h2>
          <form onSubmit={addTask} className="task-form">
            <input
              type="text"
              placeholder="What needs to happen?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Details (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <button type="submit" className="primary-btn">
              Add to flow
            </button>
          </form>

          {error && <div className="form-error">{error}</div>}

          <h2 className="section-gap">Open ({openTasks.length})</h2>
          {loading ? (
            <p className="empty-state">Loading…</p>
          ) : openTasks.length === 0 ? (
            <p className="empty-state">Nothing open. Add a task above.</p>
          ) : (
            <ul className="task-list">
              {openTasks.map((task) => (
                <li key={task.id} className="task-row">
                  <span className="task-node open" aria-hidden="true" />
                  <div className="task-body">
                    <span className="task-title">{task.title}</span>
                    {task.description && (
                      <span className="task-desc">{task.description}</span>
                    )}
                  </div>
                  <div className="task-actions">
                    <button className="small-btn" onClick={() => complete(task.id)}>
                      Mark done
                    </button>
                    <button className="small-btn danger" onClick={() => remove(task.id)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h2 className="section-gap">Done ({doneTasks.length})</h2>
          {doneTasks.length === 0 ? (
            <p className="empty-state">Completed tasks will collect here.</p>
          ) : (
            <ul className="task-list">
              {doneTasks.map((task) => (
                <li key={task.id} className="task-row done">
                  <span className="task-node done" aria-hidden="true" />
                  <div className="task-body">
                    <span className="task-title">{task.title}</span>
                  </div>
                  <div className="task-actions">
                    <button className="small-btn danger" onClick={() => remove(task.id)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="panel notifications-panel">
          <h2>Notification feed</h2>
          <p className="panel-subtitle">
            Sent by the notification microservice whenever a task event happens.
          </p>
          {notifications.length === 0 ? (
            <p className="empty-state">No notifications yet.</p>
          ) : (
            <ul className="notification-list">
              {notifications.map((n) => (
                <li key={n.id} className={`notification-item ${n.type.split(".")[1]}`}>
                  <span className="notification-type">{n.type}</span>
                  <span className="notification-message">{n.message}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>
    </div>
  );
}
