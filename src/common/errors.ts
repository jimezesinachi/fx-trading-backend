import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

export type AppErrorKey =
  | "EMAIL_ALREADY_REGISTERED"
  | "EMAIL_NOT_REGISTERED"
  | "USER_ALREADY_VERIFIED"
  | "USER_NOT_VERIFIED"
  | "BOTH_USERS_NOT_VERIFIED"
  | "USER_NOT_VERIFIED_OTP_RESENT"
  | "INVALID_CREDENTIALS"
  | "INVALID_EMAIL_OR_OTP"
  | "OTP_EXPIRED"
  | "USER_NOT_FOUND"
  | "INSUFFICIENT_BALANCE"
  | "COUNTERPARTY_INSUFFICIENT"
  | "AMOUNT_TOO_SMALL_CONVERT"
  | "AMOUNT_TOO_SMALL_TRADE"
  | "CURRENCIES_MUST_DIFFERENT"
  | "CANNOT_TRADE_SELF"
  | "FX_UNAVAILABLE"
  | "AMOUNT_INVALID"
  | "UNAUTHORIZED"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "IDEMPOTENCY_KEY_INVALID"
  | "IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD"
  | "IDEMPOTENCY_IN_PROGRESS"
  | "AMOUNT_TOO_LARGE";

interface AppErrorDefinition {
  message: string;
  error: string;
  statusCode: number;
}

const APP_ERRORS: Record<AppErrorKey, AppErrorDefinition> = {
  EMAIL_ALREADY_REGISTERED: {
    message: "Email already registered",
    error: "Bad Request",
    statusCode: 400,
  },
  EMAIL_NOT_REGISTERED: {
    message: "Email not registered",
    error: "Bad Request",
    statusCode: 400,
  },
  USER_ALREADY_VERIFIED: {
    message: "User already verified",
    error: "Bad Request",
    statusCode: 400,
  },
  USER_NOT_VERIFIED: {
    message: "User not verified",
    error: "Forbidden",
    statusCode: 403,
  },
  BOTH_USERS_NOT_VERIFIED: {
    message: "Both users must be verified",
    error: "Forbidden",
    statusCode: 403,
  },
  USER_NOT_VERIFIED_OTP_RESENT: {
    message: "User not verified. OTP resent.",
    error: "Forbidden",
    statusCode: 403,
  },
  INVALID_CREDENTIALS: {
    message: "Invalid credentials",
    error: "Unauthorized",
    statusCode: 401,
  },
  INVALID_EMAIL_OR_OTP: {
    message: "Invalid email or OTP",
    error: "Unauthorized",
    statusCode: 401,
  },
  OTP_EXPIRED: {
    message: "OTP expired",
    error: "Unauthorized",
    statusCode: 401,
  },
  USER_NOT_FOUND: {
    message: "User not found",
    error: "Not Found",
    statusCode: 404,
  },
  INSUFFICIENT_BALANCE: {
    message: "Insufficient balance",
    error: "Bad Request",
    statusCode: 400,
  },
  COUNTERPARTY_INSUFFICIENT: {
    message: "Counterparty has insufficient balance",
    error: "Bad Request",
    statusCode: 400,
  },
  AMOUNT_TOO_SMALL_CONVERT: {
    message: "Amount too small to convert at current rate",
    error: "Bad Request",
    statusCode: 400,
  },
  AMOUNT_TOO_SMALL_TRADE: {
    message: "Amount too small to trade at current rate",
    error: "Bad Request",
    statusCode: 400,
  },
  CURRENCIES_MUST_DIFFERENT: {
    message: "Currencies must be different",
    error: "Bad Request",
    statusCode: 400,
  },
  CANNOT_TRADE_SELF: {
    message: "Cannot trade with self",
    error: "Bad Request",
    statusCode: 400,
  },
  FX_UNAVAILABLE: {
    message: "FX rate service unavailable",
    error: "Service Unavailable",
    statusCode: 503,
  },
  AMOUNT_INVALID: {
    message: "amountMinor must be a positive integer string",
    error: "Bad Request",
    statusCode: 400,
  },
  UNAUTHORIZED: {
    message: "Unauthorized",
    error: "Unauthorized",
    statusCode: 401,
  },
  IDEMPOTENCY_KEY_REQUIRED: {
    message: "Idempotency-Key header required",
    error: "Bad Request",
    statusCode: 400,
  },
  IDEMPOTENCY_KEY_INVALID: {
    message: "Idempotency-Key must be a valid UUID v4",
    error: "Bad Request",
    statusCode: 400,
  },
  IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD: {
    message: "Idempotency key reused with different payload",
    error: "Bad Request",
    statusCode: 400,
  },
  IDEMPOTENCY_IN_PROGRESS: {
    message: "Idempotent request in progress",
    error: "Conflict",
    statusCode: 409,
  },
  AMOUNT_TOO_LARGE: {
    message: "amountMinor exceeds max bigint",
    error: "Bad Request",
    statusCode: 400,
  },
};

export const errorExample = (key: AppErrorKey): AppErrorDefinition =>
  APP_ERRORS[key];

export const throwAppError = (key: AppErrorKey): never => {
  const def = APP_ERRORS[key];

  if (def.statusCode === 400) {
    throw new BadRequestException(def.message);
  }
  if (def.statusCode === 401) {
    throw new UnauthorizedException(def.message);
  }
  if (def.statusCode === 403) {
    throw new ForbiddenException(def.message);
  }
  if (def.statusCode === 404) {
    throw new NotFoundException(def.message);
  }
  if (def.statusCode === 409) {
    throw new ConflictException(def.message);
  }
  if (def.statusCode === 503) {
    throw new ServiceUnavailableException(def.message);
  }

  throw new BadRequestException(def.message);
};

export function requireNotNull<T>(input: {
  value: T | null;
  key: AppErrorKey;
}): NonNullable<T> {
  const value = input.value;

  if (value === null) {
    throwAppError(input.key);
  }

  return value as NonNullable<T>;
}
