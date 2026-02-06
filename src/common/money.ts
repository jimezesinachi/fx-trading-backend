import { throwAppError } from "./errors";
import { MAX_BIGINT } from "./validators/max-bigint.validator";

const RATE_SCALE = 100000000n; // 1e8

export const assertPositiveIntegerString = (input: {
  value: string;
  fieldName: string;
}): void => {
  if (!/^[0-9]+$/.test(input.value)) {
    throwAppError("AMOUNT_INVALID");
  }

  if (input.value === "0") {
    throwAppError("AMOUNT_INVALID");
  }

  if (input.value.length > MAX_BIGINT.length || (input.value.length === MAX_BIGINT.length && input.value > MAX_BIGINT)) {
    throwAppError("AMOUNT_TOO_LARGE");
  }
};

export const parseBigInt = (input: {
  value: string;
  fieldName: string;
}): bigint => {
  assertPositiveIntegerString({
    value: input.value,
    fieldName: input.fieldName,
  });
  return BigInt(input.value);
};

export const parseRateToScaled = (input: { rateText: string }): bigint => {
  // Accept formats like "123", "123.45", "0.00001234"
  if (!/^[0-9]+(\.[0-9]+)?$/.test(input.rateText)) {
    throw new Error("Invalid rate format");
  }

  const [intPart, fracPartRaw] = input.rateText.split(".");
  const fracPart = (fracPartRaw ?? "").padEnd(8, "0").slice(0, 8);
  const scaled = BigInt(intPart) * RATE_SCALE + BigInt(fracPart || "0");
  return scaled;
};

export const multiplyAmountByRate = (input: {
  amountMinor: bigint;
  rateText: string;
}): bigint => {
  const rateScaled = parseRateToScaled({ rateText: input.rateText });
  return (input.amountMinor * rateScaled) / RATE_SCALE;
};

export const toStringAmount = (amount: bigint): string => amount.toString();
