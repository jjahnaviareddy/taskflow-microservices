import { Given, When, Then } from "@cucumber/cucumber";
import expect from "expect";
import { TaskFlowWorld, CORE_API_URL } from "../support/world";

function emailFor(name: string): string {
  return `${name}-${Date.now()}-${Math.floor(Math.random() * 100000)}@acceptance.test`;
}

Given(
  "a registered user {string}",
  async function (this: TaskFlowWorld, name: string) {
    const email = emailFor(name);
    const password = "password123";

    await this.request("POST", `${CORE_API_URL}/auth/register`, {
      body: { email, password },
    });

    expect(this.lastResponse!.status).toBe(201);

    this.users[name] = {
      email,
      password,
      token: this.lastBody.token,
      userId: this.lastBody.user.id,
    };
  }
);

Then(
  "{string} should have a valid session token",
  function (this: TaskFlowWorld, name: string) {
    const user = this.users[name];
    expect(typeof user.token).toBe("string");
    expect(user.token.length).toBeGreaterThan(10);
  }
);

When(
  "a new registration is attempted for {string} with the same email",
  async function (this: TaskFlowWorld, name: string) {
    const user = this.users[name];
    await this.request("POST", `${CORE_API_URL}/auth/register`, {
      body: { email: user.email, password: "someOtherPassword1" },
    });
  }
);

When(
  "{string} logs in with the correct password",
  async function (this: TaskFlowWorld, name: string) {
    const user = this.users[name];
    await this.request("POST", `${CORE_API_URL}/auth/login`, {
      body: { email: user.email, password: user.password },
    });
    if (this.lastResponse!.ok) {
      user.token = this.lastBody.token;
    }
  }
);

When(
  "{string} logs in with the wrong password",
  async function (this: TaskFlowWorld, name: string) {
    const user = this.users[name];
    await this.request("POST", `${CORE_API_URL}/auth/login`, {
      body: { email: user.email, password: "definitely-the-wrong-password" },
    });
  }
);

Then("the response status should be {int}", function (this: TaskFlowWorld, status: number) {
  expect(this.lastResponse!.status).toBe(status);
});

Then(
  "the response error should mention {string}",
  function (this: TaskFlowWorld, fragment: string) {
    expect(this.lastBody?.error).toEqual(expect.stringContaining(fragment));
  }
);
