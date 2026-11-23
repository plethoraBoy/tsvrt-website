import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import express, { type Request, type Response, type NextFunction } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { resolveRequestLocale, translate, type LocaleRequest } from "./common/i18n";
import { decimalReplacer } from "./common/money";
import { resolveCorsOrigins } from "../config/runtime.js";
import { initSocket } from "../lib/socket.js";

interface CreateNestAppOptions {
  /** The Express gateway initializes Socket.IO on the shared public server. */
  initSocketServer?: boolean;
}

/** Write routes whose action is derived from the authenticated user or URL. */
const BODY_OPTIONAL_WRITE_ROUTES = [
  /^\/api\/orders\/[^/]+\/cancel$/,
  /^\/api\/orders\/[^/]+\/unlink-table$/,
  /^\/api\/users\/attendance\/clock-in$/,
  /^\/api\/users\/attendance\/[^/]+\/clock-out$/,
  /^\/api\/menu-items\/[^/]+\/addon-groups\/[^/]+$/,
  // Automation/integration action routes are driven by the URL and JWT, not a body.
  /^\/api\/automation\/rules\/[^/]+\/run$/,
  /^\/api\/automation\/runs\/[^/]+\/retry$/,
  /^\/api\/automation\/scheduled-tasks\/[^/]+\/run$/,
  /^\/api\/integrations\/connections\/[^/]+\/sync$/,
];

export async function createNestApp(options: CreateNestAppOptions = {}) {
  const corsOrigins = resolveCorsOrigins();
  const app = await NestFactory.create(AppModule, { cors: { origin: corsOrigins, credentials: true } });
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
          connectSrc: ["'self'", ...corsOrigins],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  // The default gateway mounts this Express instance, so limiting here covers
  // both bare Nest and the gateway without touching the legacy app limiter.
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: config.get<number>("rateLimitMax") || 1000,
    }),
  );

  app.setGlobalPrefix("api");

  // Strip undeclared DTO properties globally. `forbidNonWhitelisted` stays off
  // because legacy clients send harmless extra fields on older DTO routes.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Nest installs its body parser during app.init(). Parse here first so the
  // empty-body guard below sees the same req.body the controllers will receive.
  // body-parser skips requests it has already parsed, so this is not duplicated.
  app.use(
    express.json({
      limit: "10mb",
      // Webhook signatures must be verified against the exact received bytes.
      // Attaching the raw body here keeps all existing controllers unchanged.
      verify: (req, _res, buffer) => {
        (req as Request & { rawBody?: string }).rawBody = buffer.toString("utf8");
      },
    })
  );

  // A generic API runner can submit an empty JSON object to a write route.
  // Reject that at the edge with a clear 400 instead of letting Prisma throw an
  // unhandled 500 deep inside a controller.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!["POST", "PUT", "PATCH"].includes(req.method)) return next();
    if (BODY_OPTIONAL_WRITE_ROUTES.some((pattern) => pattern.test(req.path))) return next();

    const body = req.body as unknown;
    const empty =
      !body ||
      (typeof body === "object" && !Array.isArray(body) && Object.keys(body as object).length === 0);
    if (empty) {
      const locale = resolveRequestLocale(req as unknown as LocaleRequest);
      return res.status(400).json({
        statusCode: 400,
        code: "badRequest",
        error: "Bad Request",
        message: translate(locale, "api.errors.emptyBody"),
      });
    }
    return next();
  });

  app.use("/health", (_req: Request, res: Response) => res.status(200).json({ status: "ok" }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    const json = res.json.bind(res);
    res.json = ((body: unknown) => json(JSON.parse(JSON.stringify(body, decimalReplacer)))) as typeof res.json;
    next();
  });

  if (options.initSocketServer !== false) {
    initSocket(app.getHttpServer(), corsOrigins);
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
      const docs = config.get<boolean>("swaggerEnabled") ? " (docs at /docs)" : "";
      return app.listen(port, () => console.log(`Nest API listening on http://localhost:${port}${docs}`));
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
