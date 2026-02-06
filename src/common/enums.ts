export type CurrencyCode = "NGN" | "USD" | "EUR" | "GBP";

export const SUPPORTED_CURRENCIES: CurrencyCode[] = [
  "NGN",
  "USD",
  "EUR",
  "GBP",
];

export enum TransactionType {
  FUND = "FUND",
  CONVERT_OUT = "CONVERT_OUT",
  CONVERT_IN = "CONVERT_IN",
  TRADE_OUT = "TRADE_OUT",
  TRADE_IN = "TRADE_IN",
}

export enum TransactionStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}
