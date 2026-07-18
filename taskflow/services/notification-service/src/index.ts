import express from "express";
import cors from "cors";
import { notificationsRouter } from "./routes/notifications";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) =>
    res.json({ status: "ok", service: "notification-service" })
  );

  app.use("/", notificationsRouter);

  app.use((_req, res) => res.status(404).json({ error: "Not found" }));

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 4100;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[notification-service] listening on port ${PORT}`);
  });
}
