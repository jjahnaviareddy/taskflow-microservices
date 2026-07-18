import { Router } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db";

export const notificationsRouter = Router();

const VALID_TYPES = new Set(["task.created", "task.completed", "task.deleted"]);

/**
 * Internal endpoint, called by the Core API (or any other service) when a
 * task event happens. In a queue-based version of this system, this is the
 * handler a consumer would call for each message off the queue.
 */
notificationsRouter.post("/internal/notify", (req, res) => {
  const { userId, taskId, type, message } = req.body || {};

  if (!userId || !taskId || !type || !message) {
    return res.status(400).json({ error: "userId, taskId, type, and message are required" });
  }
  if (!VALID_TYPES.has(type)) {
    return res.status(400).json({ error: `Unknown notification type: ${type}` });
  }

  const id = uuid();
  db.prepare(
    "INSERT INTO notifications (id, user_id, task_id, type, message) VALUES (?, ?, ?, ?, ?)"
  ).run(id, userId, taskId, type, message);

  // In a real system this is where you'd actually send an email/push/SMS.
  console.log(`[notification-service] delivered "${type}" to user ${userId}: ${message}`);

  res.status(201).json({ id });
});

/**
 * Public-ish endpoint for a client (or the frontend) to see a user's
 * notification feed.
 */
notificationsRouter.get("/users/:userId/notifications", (req, res) => {
  const notifications = db
    .prepare(
      "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC"
    )
    .all(req.params.userId);

  res.json({ notifications });
});
