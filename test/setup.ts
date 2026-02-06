process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  process.env.DATABASE_URL_TEST ??
  "postgres://postgres:postgres@localhost:5432/fx-trading-api-test";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";
process.env.OTP_TTL_MINUTES = process.env.OTP_TTL_MINUTES ?? "10";
process.env.SMTP_HOST = process.env.SMTP_HOST ?? "smtp.test";
process.env.SMTP_PORT = process.env.SMTP_PORT ?? "587";
process.env.SMTP_USER = process.env.SMTP_USER ?? "test@example.com";
process.env.SMTP_PASS = process.env.SMTP_PASS ?? "test-pass";
process.env.FX_API_KEY = process.env.FX_API_KEY ?? "test-key";
process.env.FX_CACHE_TTL_SECONDS = process.env.FX_CACHE_TTL_SECONDS ?? "60";

jest.setTimeout(20000);
