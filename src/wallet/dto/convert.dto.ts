import { IsIn, IsString, Matches } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { SUPPORTED_CURRENCIES } from "../../common/enums";

export class ConvertDto {
  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "NGN", enum: SUPPORTED_CURRENCIES })
  fromCurrency!: string;

  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "USD", enum: SUPPORTED_CURRENCIES })
  toCurrency!: string;

  @IsString()
  @Matches(/^[0-9]+$/)
  @ApiProperty({ example: "1000", description: "Minor units as string" })
  amountMinor!: string;
}
