import { setWorldConstructor, World } from "@cucumber/cucumber";
import fetch, { Response } from "node-fetch";

export const CORE_API_URL = "http://localhost:4321";
export const NOTIFICATION_SERVICE_URL = "http://localhost:4322";

export interface RegisteredUser {
  email: string;
  password: string;
  token: string;
  userId: string;
}

export class TaskFlowWorld extends World {
  users: Record<string, RegisteredUser> = {};
  tasks: Record<string, { id: string; title: string }> = {};
  lastResponse: Response | null = null;
  lastBody: any = null;

  async request(
    method: string,
    url: string,
    options: { token?: string; body?: unknown } = {}
  ): Promise<void> {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.token) headers["Authorization"] = `Bearer ${options.token}`;

    this.lastResponse = await fetch(url, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    this.lastBody = await this.lastResponse
      .clone()
      .json()
      .catch(() => null);
  }
}

setWorldConstructor(TaskFlowWorld);
