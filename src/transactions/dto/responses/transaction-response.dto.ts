import { ApiProperty } from "@nestjs/swagger";
import {
  CurrencyCode,
  TransactionStatus,
  TransactionType,
} from "../../../common/enums";

export class TransactionResponseDto {
  @ApiProperty({ example: "d4d2c0a6-6b0f-4d4f-b0c1-1d1aaee4fd93" })
  id!: string;

  @ApiProperty({ example: "d4d2c0a6-6b0f-4d4f-b0c1-1d1aaee4fd93" })
  userId!: string;

  @ApiProperty({ enum: TransactionType })
  type!: TransactionType;

  @ApiProperty({ enum: TransactionStatus })
  status!: TransactionStatus;

  @ApiProperty({
    example: "NGN",
    enum: ["NGN", "USD", "EUR", "GBP"],
    nullable: true,
  })
  fromCurrency!: CurrencyCode | null;

  @ApiProperty({
    example: "USD",
    enum: ["NGN", "USD", "EUR", "GBP"],
    nullable: true,
  })
  toCurrency!: CurrencyCode | null;

  @ApiProperty({ example: "3042", description: "Minor units as string" })
  amountMinor!: string;

  @ApiProperty({ example: "0.00123456", nullable: true })
  rateUsed!: string | null;

  @ApiProperty({
    example: "f1a7a3d8-1b6c-4b26-9c2f-2fe8d7c1a4a2",
    nullable: true,
  })
  relatedTradeId!: string | null;

  @ApiProperty({ example: { counterpartyUserId: "..." }, nullable: true })
  metadata!: Record<string, string> | null;

  @ApiProperty({ example: "2026-02-05T12:00:00.000Z" })
  createdAt!: Date;
}
