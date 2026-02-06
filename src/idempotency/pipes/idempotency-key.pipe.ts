import { Injectable, PipeTransform } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { throwAppError } from "../../common/errors";
import { IdempotencyKeyDto } from "../dto/idempotency-key.dto";

@Injectable()
export class IdempotencyKeyPipe implements PipeTransform<
  string,
  Promise<string>
> {
  async transform(value: string): Promise<string> {
    const dto = plainToInstance(IdempotencyKeyDto, {
      idempotencyKey: value?.trim(),
    });

    const errors = await validate(dto);
    if (errors.length > 0) {
      return throwAppError("IDEMPOTENCY_KEY_REQUIRED");
    }

    return dto.idempotencyKey;
  }
}
