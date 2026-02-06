export interface AppConfig {
  databaseUrl: string;
  jwtSecret: string;
  otpTtlMinutes: number;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  fxApiKey: string;
  fxCacheTtlSeconds: number;
}

export const loadConfig = (): AppConfig => {
  const getEnv = (key: string): string => {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing env var: ${key}`);
    }

    return value;
  };

  return {
    databaseUrl: getEnv("DATABASE_URL"),
    jwtSecret: getEnv("JWT_SECRET"),

    otpTtlMinutes: Number(getEnv("OTP_TTL_MINUTES")),

    smtpHost: getEnv("SMTP_HOST"),
    smtpPort: Number(getEnv("SMTP_PORT")),
    smtpUser: getEnv("SMTP_USER"),
    smtpPass: getEnv("SMTP_PASS"),

    fxApiKey: getEnv("FX_API_KEY"),
    fxCacheTtlSeconds: Number(getEnv("FX_CACHE_TTL_SECONDS")),
  };
};
