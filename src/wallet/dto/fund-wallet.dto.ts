import { IsIn, IsString, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { SUPPORTED_CURRENCIES } from "../../common/enums";

export class FundWalletDto {
  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "NGN", enum: SUPPORTED_CURRENCIES })
  currency!: string;

  @IsString()
  @Matches(/^[0-9]+$/)
  @ApiProperty({ example: "3042", description: "Minor units as string" })
  amountMinor!: string;
}
