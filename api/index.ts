import { createApiApp } from "../server/app.js";
import type express from "express";

const app = createApiApp();

export default function handler(req: express.Request, res: express.Response) {
  // Restore original /api/... path when Vercel rewrites /api/(.*) -> /api/index?__vpath=$1
  const rawUrl = req.url || "/";
  const qIndex = rawUrl.indexOf("?");
  if (qIndex !== -1) {
    const params = new URLSearchParams(rawUrl.slice(qIndex + 1));
    const vpath = params.get("__vpath");
    if (vpath !== null) {
      params.delete("__vpath");
      const remaining = params.toString();
      req.url = `/api/${vpath}${remaining ? `?${remaining}` : ""}`;
    }
  }
  return app(req, res);
}
