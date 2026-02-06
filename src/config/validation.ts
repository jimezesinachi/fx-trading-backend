import { AppConfig } from "./configuration";

export const validateConfig = (config: AppConfig): void => {
  const numberFields: Array<keyof AppConfig> = [
    "otpTtlMinutes",
    "smtpPort",
    "fxCacheTtlSeconds",
  ];

  for (const field of numberFields) {
    const value = config[field];
    if (typeof value !== "number" || Number.isNaN(value)) {
      throw new Error(`Invalid numeric env var: ${String(field)}`);
    }
  }
};
