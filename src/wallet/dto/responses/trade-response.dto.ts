import { ApiProperty } from "@nestjs/swagger";

export class TradeResponseDto {
  @ApiProperty({ example: "0.00123456" })
  rateUsed!: string;

  @ApiProperty({ example: "500000", description: "Minor units as string" })
  fromAmountMinor!: string;

  @ApiProperty({ example: "650", description: "Minor units as string" })
  toAmountMinor!: string;
}
