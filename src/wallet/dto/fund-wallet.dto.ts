import { IsIn, IsString, Matches, NotEquals } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { SUPPORTED_CURRENCIES } from "../../common/enums";
import { MaxBigIntString } from "../../common/validators/max-bigint.validator";

export class FundWalletDto {
  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "NGN", enum: SUPPORTED_CURRENCIES })
  currency!: string;

  @IsString()
  @Matches(/^[0-9]+$/)
  @NotEquals("0", { message: "amountMinor must be greater than 0" })
  @MaxBigIntString({ message: "amountMinor exceeds max bigint" })
  @ApiProperty({ example: "3042", description: "Minor units as string" })
  amountMinor!: string;
}
