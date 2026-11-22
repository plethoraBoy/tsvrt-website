import { createServer } from "http";
import { app } from "./app.js";
import { config } from "./config.js";
import { resolveCorsOrigins } from "./config/runtime.js";
import { initSocket } from "./lib/socket.js";

const httpServer = createServer(app);
initSocket(httpServer, resolveCorsOrigins());

httpServer.listen(config.port, () => {
  console.log(`POS backend running on http://localhost:${config.port}`);
});