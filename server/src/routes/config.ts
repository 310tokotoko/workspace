import { Router } from "express";

export const configRouter = Router();

// Placeholder — implemented in Phase 1
configRouter.get("/", (_req, res) => {
  res.json({ outputDir: "", scrapeMode: "today_only" });
});
