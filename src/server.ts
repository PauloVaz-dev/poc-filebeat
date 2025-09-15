import express, { Request, Response } from "express";
import { Pino } from "./pino";
import { Severity } from "./logger.abstract";

const app = express();

const logger = Pino.create({
  appName: process.env.APP_NAME || "poc-filebeat",
  appVersion: process.env.APP_VERSION || "1.0.0",
  transports: {
    stdout: { severity: Severity.info },
  },
});

const port = Number(process.env.PORT || 3000);

app.get("/health", (_req: Request, res: Response) => {
  logger?.info("healthcheck");
  res.status(200).json({ status: "ok" });
});

app.listen(port, () => {
  logger?.info("server_started", { port });
});
