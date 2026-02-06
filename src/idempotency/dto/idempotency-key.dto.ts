import { IsUUID } from "class-validator";

export class IdempotencyKeyDto {
  @IsUUID("4")
  idempotencyKey!: string;
}
