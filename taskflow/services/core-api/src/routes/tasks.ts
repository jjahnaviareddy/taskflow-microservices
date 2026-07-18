import { Router } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { notify } from "../notifier";

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

type TaskRow = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: "open" | "completed";
  created_at: string;
  completed_at: string | null;
};

tasksRouter.get("/", (req: AuthedRequest, res) => {
  const tasks = db
    .prepare("SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.userId) as TaskRow[];
  res.json({ tasks });
});

tasksRouter.post("/", (req: AuthedRequest, res) => {
  const { title, description } = req.body || {};
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }

  const id = uuid();
  db.prepare(
    "INSERT INTO tasks (id, user_id, title, description) VALUES (?, ?, ?, ?)"
  ).run(id, req.userId, title.trim(), description || "");

  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as TaskRow;

  notify({
    userId: req.userId!,
    type: "task.created",
    taskId: id,
    message: `New task created: "${task.title}"`,
  });

  res.status(201).json({ task });
});

tasksRouter.patch("/:id/complete", (req: AuthedRequest, res) => {
  const task = db
    .prepare("SELECT * FROM tasks WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.userId) as TaskRow | undefined;

  if (!task) return res.status(404).json({ error: "Task not found" });
  if (task.status === "completed") {
    return res.status(409).json({ error: "Task is already completed" });
  }

  db.prepare(
    "UPDATE tasks SET status = 'completed', completed_at = datetime('now') WHERE id = ?"
  ).run(task.id);

  const updated = db.prepare("SELECT * FROM tasks WHERE id = ?").get(task.id) as TaskRow;

  notify({
    userId: req.userId!,
    type: "task.completed",
    taskId: task.id,
    message: `Task completed: "${task.title}"`,
  });

  res.json({ task: updated });
});

tasksRouter.delete("/:id", (req: AuthedRequest, res) => {
  const task = db
    .prepare("SELECT * FROM tasks WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.userId) as TaskRow | undefined;

  if (!task) return res.status(404).json({ error: "Task not found" });

  db.prepare("DELETE FROM tasks WHERE id = ?").run(task.id);

  notify({
    userId: req.userId!,
    type: "task.deleted",
    taskId: task.id,
    message: `Task deleted: "${task.title}"`,
  });

  res.status(204).send();
});
