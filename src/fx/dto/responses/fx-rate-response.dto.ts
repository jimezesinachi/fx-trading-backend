import { ApiProperty } from "@nestjs/swagger";
import { CurrencyCode } from "../../../common/enums";

export class FxRateResponseDto {
  @ApiProperty({ example: "NGN", enum: ["NGN", "USD", "EUR", "GBP"] })
  base!: CurrencyCode;

  @ApiProperty({ example: "USD", enum: ["NGN", "USD", "EUR", "GBP"] })
  quote!: CurrencyCode;

  @ApiProperty({ example: "0.00123456" })
  rate!: string;
}
