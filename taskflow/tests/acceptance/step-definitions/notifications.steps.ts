import { When, Then } from "@cucumber/cucumber";
import expect from "expect";
import fetch from "node-fetch";
import { TaskFlowWorld, NOTIFICATION_SERVICE_URL } from "../support/world";

async function pollForNotification(
  userId: string,
  type: string,
  timeoutMs = 3000
): Promise<any[]> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await fetch(`${NOTIFICATION_SERVICE_URL}/users/${userId}/notifications`);
    const body = await res.json();
    const matches = (body.notifications || []).filter((n: any) => n.type === type);
    if (matches.length > 0) return matches;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return [];
}

Then(
  "{string} should eventually have a notification of type {string}",
  async function (this: TaskFlowWorld, name: string, type: string) {
    const user = this.users[name];
    const matches = await pollForNotification(user.userId, type);
    expect(matches.length).toBeGreaterThan(0);
    (this as any).lastNotificationMatches = matches;
  }
);

Then(
  "that notification message should mention {string}",
  function (this: TaskFlowWorld, fragment: string) {
    const matches = (this as any).lastNotificationMatches;
    const found = matches.some((n: any) => n.message.includes(fragment));
    expect(found).toBe(true);
  }
);

When("{string} checks their notification feed", async function (this: TaskFlowWorld, name: string) {
  const user = this.users[name];
  await this.request("GET", `${NOTIFICATION_SERVICE_URL}/users/${user.userId}/notifications`);
});

Then(
  "{string} should have {int} notifications",
  function (this: TaskFlowWorld, _name: string, count: number) {
    expect(this.lastBody.notifications.length).toBe(count);
  }
);
