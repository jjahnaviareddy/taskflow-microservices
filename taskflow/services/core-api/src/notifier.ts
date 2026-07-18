import fetch from "node-fetch";

const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL || "http://localhost:4100";

export type NotificationEvent = {
  userId: string;
  type: "task.created" | "task.completed" | "task.deleted";
  message: string;
  taskId: string;
};

/**
 * Fire-and-forget call to the Notification Service.
 *
 * Deliberately does NOT throw: a notification-service outage should never
 * break task operations in the Core API. In a production system this is
 * exactly the seam where you'd swap in a message queue (RabbitMQ/SQS) with
 * an outbox table for guaranteed delivery instead of a bare HTTP call.
 */
export async function notify(event: NotificationEvent): Promise<void> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);

    await fetch(`${NOTIFICATION_SERVICE_URL}/internal/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
      signal: controller.signal as any,
    });

    clearTimeout(timeout);
  } catch (err) {
    // Swallow errors so a downed notification service never fails a task request.
    console.error("[notifier] failed to deliver notification:", (err as Error).message);
  }
}
