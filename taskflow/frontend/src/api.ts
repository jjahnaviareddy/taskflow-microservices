const CORE_API_URL = import.meta.env.VITE_CORE_API_URL || "http://localhost:4000";
const NOTIFICATION_SERVICE_URL =
  import.meta.env.VITE_NOTIFICATION_SERVICE_URL || "http://localhost:4100";

export type Task = {
  id: string;
  title: string;
  description: string;
  status: "open" | "completed";
  created_at: string;
  completed_at: string | null;
};

export type Notification = {
  id: string;
  type: string;
  message: string;
  created_at: string;
};

export type AuthResult = {
  token: string;
  user: { id: string; email: string };
};

async function handle<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed with status ${res.status}`);
  }
  return body as T;
}

export const api = {
  register(email: string, password: string): Promise<AuthResult> {
    return fetch(`${CORE_API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).then((r) => handle<AuthResult>(r));
  },

  login(email: string, password: string): Promise<AuthResult> {
    return fetch(`${CORE_API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).then((r) => handle<AuthResult>(r));
  },

  listTasks(token: string): Promise<{ tasks: Task[] }> {
    return fetch(`${CORE_API_URL}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => handle(r));
  },

  createTask(token: string, title: string, description: string): Promise<{ task: Task }> {
    return fetch(`${CORE_API_URL}/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, description }),
    }).then((r) => handle(r));
  },

  completeTask(token: string, id: string): Promise<{ task: Task }> {
    return fetch(`${CORE_API_URL}/tasks/${id}/complete`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => handle(r));
  },

  deleteTask(token: string, id: string): Promise<void> {
    return fetch(`${CORE_API_URL}/tasks/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => {
      if (!r.ok) throw new Error(`Failed to delete task (${r.status})`);
    });
  },

  listNotifications(userId: string): Promise<{ notifications: Notification[] }> {
    return fetch(`${NOTIFICATION_SERVICE_URL}/users/${userId}/notifications`).then((r) =>
      handle(r)
    );
  },
};
