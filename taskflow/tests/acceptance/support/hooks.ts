import { BeforeAll, AfterAll } from "@cucumber/cucumber";
import path from "path";
import fs from "fs";
import { Server } from "http";

let coreServer: Server;
let notificationServer: Server;

const TMP_DIR = path.join(__dirname, "..", ".tmp");

BeforeAll({ timeout: 20000 }, async function () {
  fs.mkdirSync(TMP_DIR, { recursive: true });

  // Point each service at a fresh, isolated SQLite file for this test run,
  // and wire the Core API at the fixed test port for the Notification Service.
  process.env.DB_PATH = path.join(TMP_DIR, `core-${Date.now()}.db`);
  process.env.JWT_SECRET = "acceptance-test-secret";
  process.env.NOTIFICATION_SERVICE_URL = "http://localhost:4322";

  // Fresh require cache entry per run in case cucumber reuses the process.
  delete require.cache[
    require.resolve(path.join(__dirname, "..", "..", "..", "services", "core-api", "src", "index"))
  ];
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createApp: createCoreApp } = require(path.join(
    __dirname,
    "..",
    "..",
    "..",
    "services",
    "core-api",
    "src",
    "index"
  ));

  process.env.DB_PATH = path.join(TMP_DIR, `notifications-${Date.now()}.db`);
  delete require.cache[
    require.resolve(
      path.join(__dirname, "..", "..", "..", "services", "notification-service", "src", "index")
    )
  ];
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createApp: createNotificationApp } = require(path.join(
    __dirname,
    "..",
    "..",
    "..",
    "services",
    "notification-service",
    "src",
    "index"
  ));

  await new Promise<void>((resolve) => {
    notificationServer = createNotificationApp().listen(4322, resolve);
  });

  await new Promise<void>((resolve) => {
    coreServer = createCoreApp().listen(4321, resolve);
  });
});

AfterAll(async function () {
  await new Promise((resolve) => coreServer?.close(resolve));
  await new Promise((resolve) => notificationServer?.close(resolve));
});
