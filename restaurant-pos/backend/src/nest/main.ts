import "reflect-metadata";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { decimalReplacer } from "./common/money";
import { initSocket } from "../lib/socket.js";

interface CreateNestAppOptions {
  /** The Express gateway initializes Socket.IO on the shared public server. */
  initSocketServer?: boolean;
}

export async function createNestApp(options: CreateNestAppOptions = {}) {
  const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
  const app = await NestFactory.create(AppModule, { cors: { origin: corsOrigin, credentials: true } });
  const config = app.get(ConfigService);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https://validator.swagger.io"],
          connectSrc: ["'self'", corsOrigin],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.setGlobalPrefix("api");
  app.use("/health", (_req: Request, res: Response) => res.status(200).json({ status: "ok" }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    const json = res.json.bind(res);
    res.json = ((body: unknown) => json(JSON.parse(JSON.stringify(body, decimalReplacer)))) as typeof res.json;
    next();
  });

  if (options.initSocketServer !== false) {
    initSocket(app.getHttpServer(), config.get<string>("corsOrigin") || corsOrigin);
  }

  if (config.get<boolean>("swaggerEnabled")) {
    const document = new DocumentBuilder()
      .setTitle("Restaurant POS API")
      .setDescription("NestJS API with rotating refresh tokens, RBAC, exact money arithmetic and audit history")
      .setVersion("1.0.0")
      .addBearerAuth()
      .build();
    SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, document));
  }

  return app;
}

if (require.main === module) {
  createNestApp()
    .then((app) => {
      const config = app.get(ConfigService);
      const port = config.get<number>("port") || 4000;
      return app.listen(port, () => console.log(`Nest API listening on http://localhost:${port} (docs at /docs)`));
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
