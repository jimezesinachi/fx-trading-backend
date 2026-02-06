import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from "@nestjs/swagger";
import { FxService } from "./fx.service";
import { FxRatesQueryDto } from "./dto/fx-rates-query.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrencyCode } from "../common/enums";
import { FxRateResponseDto } from "./dto/responses/fx-rate-response.dto";
import { ErrorResponseDto } from "../common/dto/error-response.dto";
import { errorExample } from "../common/errors";

@Controller("fx")
@UseGuards(JwtAuthGuard)
@ApiTags("fx")
@ApiBearerAuth()
@ApiExtraModels(ErrorResponseDto)
export class FxController {
  constructor(private readonly fxService: FxService) {}

  @Get("rates")
  @ApiOkResponse({ type: FxRateResponseDto })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  @ApiServiceUnavailableResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("FX_UNAVAILABLE"),
    },
  })
  async getRates(@Query() query: FxRatesQueryDto): Promise<FxRateResponseDto> {
    const rate = await this.fxService.getRate({
      base: query.base as CurrencyCode,
      quote: query.quote as CurrencyCode,
    });

    return {
      base: query.base as CurrencyCode,
      quote: query.quote as CurrencyCode,
      rate,
    };
  }
}
