import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";
import { throwAppError } from "../common/errors";
import { IdempotencyKeyDto } from "./dto/idempotency-key.dto";

export const IdempotencyKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    const raw =
      request.headers["idempotency-key"] ?? request.headers["Idempotency-Key"];

    const value = Array.isArray(raw)
      ? (raw[0] ?? "")
      : typeof raw === "string"
        ? raw
        : "";
    const trimmed = value.trim();

    const dto = plainToInstance(IdempotencyKeyDto, {
      idempotencyKey: trimmed,
    });

    const errors = validateSync(dto);

    if (errors.length > 0) {
      if (!trimmed) {
        return throwAppError("IDEMPOTENCY_KEY_REQUIRED");
      }
      return throwAppError("IDEMPOTENCY_KEY_INVALID");
    }

    return trimmed;
  },
);
