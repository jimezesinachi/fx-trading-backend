import { IsIn, IsString, IsUUID, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { SUPPORTED_CURRENCIES } from "../../common/enums";

export class TradeDto {
  @IsUUID()
  @ApiProperty({ example: "c9a6469e-8c3b-4d1c-9f2b-2cd1f7c9b3d3" })
  counterpartyUserId!: string;

  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "NGN", enum: SUPPORTED_CURRENCIES })
  fromCurrency!: string;

  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "USD", enum: SUPPORTED_CURRENCIES })
  toCurrency!: string;

  @IsString()
  @Matches(/^[0-9]+$/)
  @ApiProperty({ example: "500000", description: "Minor units as string" })
  amountMinor!: string;
}
