import { Router } from "express";
import type { ConfigManager } from "../services/ConfigManager.js";

export function createScrapeRouter(_configManager: ConfigManager): Router {
  const router = Router();

  // Placeholder — implemented in Phase 2
  router.post("/", (_req, res) => {
    res.status(501).json({ error: "Not implemented" });
  });

  router.post("/all", (_req, res) => {
    res.status(501).json({ error: "Not implemented" });
  });

  return router;
}
