import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { tasksRouter } from "./routes/tasks";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok", service: "core-api" }));

  app.use("/auth", authRouter);
  app.use("/tasks", tasksRouter);

  app.use((_req, res) => res.status(404).json({ error: "Not found" }));

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[core-api] listening on port ${PORT}`);
  });
}
