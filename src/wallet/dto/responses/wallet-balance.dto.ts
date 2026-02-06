import { ApiProperty } from "@nestjs/swagger";
import { CurrencyCode } from "../../../common/enums";

export class WalletBalanceDto {
  @ApiProperty({ example: "NGN", enum: ["NGN", "USD", "EUR", "GBP"] })
  currency!: CurrencyCode;

  @ApiProperty({ example: "3042", description: "Minor units as string" })
  balanceMinor!: string;
}
