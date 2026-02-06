import { ApiProperty } from "@nestjs/swagger";
import { CurrencyCode } from "../../../common/enums";

export class FundResponseDto {
  @ApiProperty({ example: "NGN", enum: ["NGN", "USD", "EUR", "GBP"] })
  currency!: CurrencyCode;

  @ApiProperty({ example: "5000", description: "Minor units as string" })
  balanceMinor!: string;
}
