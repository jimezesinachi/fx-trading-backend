import { IsIn } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { SUPPORTED_CURRENCIES } from "../../common/enums";

export class FxRatesQueryDto {
  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "NGN", enum: SUPPORTED_CURRENCIES })
  base!: string;

  @IsIn(SUPPORTED_CURRENCIES)
  @ApiProperty({ example: "USD", enum: SUPPORTED_CURRENCIES })
  quote!: string;
}
