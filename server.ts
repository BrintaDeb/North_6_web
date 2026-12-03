try {
  process.loadEnvFile?.();
} catch {
  // .env optional if environment variables are set externally
}

import express from "express";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { createApiApp } from "./server/app.js";
import { startDailyBackupScheduler } from "./server/backup.js";

async function startServer() {
  const app = createApiApp();
  startDailyBackupScheduler();

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`NORTH 6 server running at http://localhost:${port}`);
  });
}

startServer().catch(() => {
  console.error("Failed to initialize NORTH 6 server.");
  process.exit(1);
});
