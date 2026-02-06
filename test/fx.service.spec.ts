import { FxService } from "../src/fx/fx.service";
import { ConfigService } from "@nestjs/config";
import { AppConfig } from "../src/config/configuration";

describe("FxService", () => {
  const appConfig: AppConfig = {
    databaseUrl: "postgres://test",
    jwtSecret: "test",
    otpTtlMinutes: 10,
    smtpHost: "smtp.test",
    smtpPort: 587,
    smtpUser: "test@example.com",
    smtpPass: "test",
    fxApiKey: "test-key",
    fxCacheTtlSeconds: 1,
  };

  const configService = {
    get: <T>(key: string): T | undefined => {
      if (key === "app") {
        return appConfig as T;
      }
      return undefined;
    },
  } as ConfigService<{ app: AppConfig }>;

  it("returns cached rate when available", async () => {
    const service = new FxService(configService);

    const fetchMock = jest
      .spyOn(global as { fetch: typeof fetch }, "fetch")
      .mockResolvedValue({
        ok: true,
        json: async () => ({ conversion_rates: { USD: 0.5 } }),
      } as Response);

    const rate1 = await service.getRate({ base: "NGN", quote: "USD" });
    const rate2 = await service.getRate({ base: "NGN", quote: "USD" });

    expect(rate1).toBe("0.5");
    expect(rate2).toBe("0.5");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockRestore();
  });
});
