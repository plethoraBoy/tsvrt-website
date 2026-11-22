import "reflect-metadata";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { config } from "./config.js";
import { resolveCorsOrigins } from "./config/runtime.js";
import { initSocket } from "./lib/socket.js";
import { createNestApp } from "./nest/main.js";

/**
 * Public Express service entrypoint.
 *
 * The full domain API remains in the Nest application, which is mounted as a
 * service behind this Express gateway. Socket.IO is initialized once on the
 * shared public server so service emissions reach gateway clients.
 */
export async function createGateway() {
  const nestApp = await createNestApp({ initSocketServer: false });
  await nestApp.init();
  const gateway = express();

  gateway.disable("x-powered-by");
  gateway.use(cors({ origin: resolveCorsOrigins(), credentials: true }));
  gateway.get("/health", (_req, res) => res.json({ status: "ok" }));
  gateway.use(nestApp.getHttpAdapter().getInstance());

  const server = createServer(gateway);
  initSocket(server, resolveCorsOrigins());

  return { gateway, server, nestApp };
}

if (require.main === module) {
  createGateway()
    .then(({ server }) => {
      server.listen(config.port, () => {
        console.log(`Express gateway listening on http://localhost:${config.port}`);
      });
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
