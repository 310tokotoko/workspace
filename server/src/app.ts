import express from "express";
import cors from "cors";
import { companiesRouter } from "./routes/companies.js";
import { configRouter } from "./routes/config.js";
import { scrapeRouter } from "./routes/scrape.js";
import { articlesRouter } from "./routes/articles.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // API routes
  app.use("/api/companies", companiesRouter);
  app.use("/api/config", configRouter);
  app.use("/api/scrape", scrapeRouter);
  app.use("/api/articles", articlesRouter);

  // Error handling middleware
  app.use(errorHandler);

  return app;
}
