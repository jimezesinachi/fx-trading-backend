import { ApiProperty } from "@nestjs/swagger";
import { CurrencyCode } from "../../../common/enums";

export class ConvertResponseDto {
  @ApiProperty({ example: "NGN", enum: ["NGN", "USD", "EUR", "GBP"] })
  fromCurrency!: CurrencyCode;

  @ApiProperty({ example: "USD", enum: ["NGN", "USD", "EUR", "GBP"] })
  toCurrency!: CurrencyCode;

  @ApiProperty({ example: "2000", description: "Minor units as string" })
  fromBalanceMinor!: string;

  @ApiProperty({ example: "150", description: "Minor units as string" })
  toBalanceMinor!: string;

  @ApiProperty({ example: "0.00123456" })
  rateUsed!: string;
}
