import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppConfig } from "../config/configuration";
import { CurrencyCode } from "../common/enums";
import { throwAppError } from "../common/errors";

interface CachedRate {
  rate: string;
  updatedAt: number;
}

interface FxApiResponse {
  rates?: Record<string, number>;
  conversion_rates?: Record<string, number>;
  conversion_rate?: number;
  [key: string]: string | number | Record<string, number> | undefined;
}

@Injectable()
export class FxService {
  private readonly cache = new Map<string, CachedRate>();
  private readonly graceMs = 10 * 60 * 1000;

  constructor(
    private readonly configService: ConfigService<{ app: AppConfig }>,
  ) {}

  async getRate(input: {
    base: CurrencyCode;
    quote: CurrencyCode;
  }): Promise<string> {
    if (input.base === input.quote) {
      return "1";
    }

    const key = `${input.base}:${input.quote}`;
    const cached = this.cache.get(key);
    const config = this.getConfig();
    const ttlMs = config.fxCacheTtlSeconds * 1000;

    if (cached && Date.now() - cached.updatedAt <= ttlMs) {
      return cached.rate;
    }

    try {
      const rate = await this.fetchRate({
        base: input.base,
        quote: input.quote,
      });

      this.cache.set(key, { rate, updatedAt: Date.now() });
      return rate;
    } catch (error) {
      if (cached && Date.now() - cached.updatedAt <= ttlMs + this.graceMs) {
        return cached.rate;
      }
    }

    return throwAppError("FX_UNAVAILABLE");
  }

  private async fetchRate(input: {
    base: CurrencyCode;
    quote: CurrencyCode;
  }): Promise<string> {
    const config = this.getConfig();

    const url = buildExchangeRateApiUrl({
      apiKey: config.fxApiKey,
      base: input.base,
    });

    const response = await fetch(url, { method: "GET" });
    if (!response.ok) {
      throw new Error("FX API error!");
    }

    const data = (await response.json()) as FxApiResponse;
    const rateFromConversionRates = this.readRateField({
      data,
      field: "conversion_rates",
      quote: input.quote,
    });

    if (rateFromConversionRates !== null) {
      return this.validateRate(rateFromConversionRates);
    }

    const directRate = data["conversion_rate"];
    if (typeof directRate === "number") {
      return this.validateRate(String(directRate));
    }

    return throwAppError("FX_UNAVAILABLE");
  }

  private readRateField(input: {
    data: FxApiResponse;
    field: string;
    quote: string;
  }): string | null {
    const rates = input.data[input.field];

    if (rates && typeof rates === "object") {
      const record = rates as Record<string, number>;
      const rate = record[input.quote];
      if (typeof rate === "number") {
        return String(rate);
      }
    }

    return null;
  }

  private validateRate(rateText: string): string {
    if (!/^[0-9]+(\.[0-9]+)?$/.test(rateText)) {
      return throwAppError("FX_UNAVAILABLE");
    }
    if (Number(rateText) <= 0) {
      return throwAppError("FX_UNAVAILABLE");
    }
    return rateText;
  }

  private getConfig(): AppConfig {
    const config = this.configService.get<AppConfig>("app");
    if (!config) {
      throw new Error("Missing config!");
    }

    return config;
  }
}

const buildExchangeRateApiUrl = (input: {
  apiKey: string;
  base: CurrencyCode;
}): string => {
  return `https://v6.exchangerate-api.com/v6/${input.apiKey}/latest/${input.base}`;
};
