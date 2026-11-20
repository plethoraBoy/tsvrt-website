export interface AppConfiguration {
  port: number;
  jwtSecret: string;
  jwtRefreshSecret: string;
  corsOrigin: string;
  databaseUrl?: string;
  redisUrl?: string;
  swaggerEnabled: boolean;
  rateLimitMax: number;
}

export default (): AppConfiguration => ({
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  databaseUrl: process.env.DATABASE_URL,
  redisUrl: process.env.REDIS_URL,
  swaggerEnabled: process.env.SWAGGER_ENABLED !== "false",
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 1000),
});
