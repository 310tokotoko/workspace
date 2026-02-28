import { Router } from "express";

export const scrapeRouter = Router();

// Placeholder — implemented in Phase 2
scrapeRouter.post("/", (_req, res) => {
  res.status(501).json({ error: "Not implemented" });
});

scrapeRouter.post("/all", (_req, res) => {
  res.status(501).json({ error: "Not implemented" });
});
