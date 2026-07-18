import { Given, When, Then } from "@cucumber/cucumber";
import expect from "expect";
import { TaskFlowWorld, CORE_API_URL } from "../support/world";

Given(
  "{string} has created a task titled {string}",
  async function (this: TaskFlowWorld, name: string, title: string) {
    const user = this.users[name];
    await this.request("POST", `${CORE_API_URL}/tasks`, {
      token: user.token,
      body: { title },
    });
    expect(this.lastResponse!.status).toBe(201);
    this.tasks[name] = { id: this.lastBody.task.id, title };
  }
);

Given(
  "{string} has marked that task as completed",
  async function (this: TaskFlowWorld, name: string) {
    const user = this.users[name];
    const task = this.tasks[name];
    await this.request("PATCH", `${CORE_API_URL}/tasks/${task.id}/complete`, {
      token: user.token,
    });
    expect(this.lastResponse!.status).toBe(200);
  }
);

When(
  "{string} creates a task titled {string}",
  async function (this: TaskFlowWorld, name: string, title: string) {
    const user = this.users[name];
    await this.request("POST", `${CORE_API_URL}/tasks`, {
      token: user.token,
      body: { title },
    });
    if (this.lastResponse!.ok) {
      this.tasks[name] = { id: this.lastBody.task.id, title };
    }
  }
);

When(
  "{string} marks that task as completed",
  async function (this: TaskFlowWorld, name: string) {
    const user = this.users[name];
    const task = this.tasks[name];
    await this.request("PATCH", `${CORE_API_URL}/tasks/${task.id}/complete`, {
      token: user.token,
    });
  }
);

When("{string} deletes that task", async function (this: TaskFlowWorld, name: string) {
  const user = this.users[name];
  const task = this.tasks[name];
  await this.request("DELETE", `${CORE_API_URL}/tasks/${task.id}`, {
    token: user.token,
  });
});

When("{string} lists their tasks", async function (this: TaskFlowWorld, name: string) {
  const user = this.users[name];
  await this.request("GET", `${CORE_API_URL}/tasks`, { token: user.token });
});

When(
  "an unauthenticated request is made to list tasks",
  async function (this: TaskFlowWorld) {
    await this.request("GET", `${CORE_API_URL}/tasks`);
  }
);

Then(
  "{string} should see {int} task titled {string} with status {string}",
  async function (this: TaskFlowWorld, name: string, count: number, title: string, status: string) {
    const user = this.users[name];
    await this.request("GET", `${CORE_API_URL}/tasks`, { token: user.token });
    const matches = this.lastBody.tasks.filter(
      (t: any) => t.title === title && t.status === status
    );
    expect(matches.length).toBe(count);
  }
);

Then("{string} should see {int} tasks", async function (this: TaskFlowWorld, name: string, count: number) {
  const user = this.users[name];
  await this.request("GET", `${CORE_API_URL}/tasks`, { token: user.token });
  expect(this.lastBody.tasks.length).toBe(count);
});
