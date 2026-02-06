import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from "@nestjs/swagger";
import { WalletService } from "./wallet.service";
import { FundWalletDto } from "./dto/fund-wallet.dto";
import { ConvertDto } from "./dto/convert.dto";
import { TradeDto } from "./dto/trade.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { CurrencyCode } from "../common/enums";
import { TradesService } from "../trades/trades.service";
import { WalletBalancesResponseDto } from "./dto/responses/wallet-balances-response.dto";
import { FundResponseDto } from "./dto/responses/fund-response.dto";
import { ConvertResponseDto } from "./dto/responses/convert-response.dto";
import { TradeResponseDto } from "./dto/responses/trade-response.dto";
import { ErrorResponseDto } from "../common/dto/error-response.dto";
import { errorExample } from "../common/errors";
import { IdempotencyService } from "../idempotency/idempotency.service";
import { IdempotencyKey } from "../idempotency/idempotency-key.decorator";

@Controller("wallet")
@UseGuards(JwtAuthGuard)
@ApiTags("wallet")
@ApiBearerAuth()
@ApiExtraModels(ErrorResponseDto)
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    private readonly tradesService: TradesService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  @Get()
  @ApiOkResponse({ type: WalletBalancesResponseDto })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  @ApiForbiddenResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_VERIFIED"),
    },
  })
  @ApiNotFoundResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_FOUND"),
    },
  })
  async getBalances(
    @CurrentUser() user: AuthUser,
  ): Promise<WalletBalancesResponseDto> {
    const balances = await this.walletService.getBalances({
      userId: user.userId,
    });
    return {
      balances: balances.map((b) => ({
        currency: b.currency,
        balanceMinor: b.balanceMinor,
      })),
    };
  }

  @Post("fund")
  @HttpCode(200)
  @ApiOkResponse({ type: FundResponseDto })
  @ApiHeader({
    name: "Idempotency-Key",
    required: true,
    example: "8b8a24a7-1c52-40c3-8f1f-204c8d971e52",
  })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  @ApiBadRequestResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      examples: {
        amountInvalid: { value: errorExample("AMOUNT_INVALID") },
        missingKey: { value: errorExample("IDEMPOTENCY_KEY_REQUIRED") },
        invalidKey: { value: errorExample("IDEMPOTENCY_KEY_INVALID") },
        keyReuse: {
          value: errorExample("IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD"),
        },
      },
    },
  })
  @ApiConflictResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("IDEMPOTENCY_IN_PROGRESS"),
    },
  })
  @ApiForbiddenResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_VERIFIED"),
    },
  })
  @ApiNotFoundResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_FOUND"),
    },
  })
  async fund(
    @CurrentUser() user: AuthUser,
    @Body() dto: FundWalletDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<FundResponseDto> {
    const requestHash = this.idempotencyService.computeRequestHash({
      userId: user.userId,
      endpoint: "wallet:fund",
      payload: JSON.stringify(dto),
    });

    const { record, isNew } = await this.idempotencyService.startOrGet({
      userId: user.userId,
      key: idempotencyKey,
      endpoint: "wallet:fund",
      requestHash,
    });

    if (!isNew) {
      return this.idempotencyService.handleExisting<FundResponseDto>({
        record,
      });
    }

    try {
      const result = await this.walletService.fund({
        userId: user.userId,
        currency: dto.currency as CurrencyCode,
        amountMinor: dto.amountMinor,
      });
      const response = {
        currency: dto.currency as CurrencyCode,
        balanceMinor: result.balanceMinor,
      };
      await this.idempotencyService.markCompleted({
        recordId: record.id,
        responseBody: JSON.stringify(response),
        responseStatus: 200,
      });
      return response;
    } catch (error) {
      await this.idempotencyService.markFailed({
        recordId: record.id,
        responseBody: JSON.stringify({
          message: "Failed",
          error: "Bad Request",
          statusCode: 400,
        }),
        responseStatus: 400,
      });
      throw error;
    }
  }

  @Post("convert")
  @HttpCode(200)
  @ApiOkResponse({ type: ConvertResponseDto })
  @ApiHeader({
    name: "Idempotency-Key",
    required: true,
    example: "8b8a24a7-1c52-40c3-8f1f-204c8d971e52",
  })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  @ApiBadRequestResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      examples: {
        insufficient: {
          value: errorExample("INSUFFICIENT_BALANCE"),
        },
        tooSmall: {
          value: errorExample("AMOUNT_TOO_SMALL_CONVERT"),
        },
        sameCurrency: {
          value: errorExample("CURRENCIES_MUST_DIFFERENT"),
        },
        missingKey: {
          value: errorExample("IDEMPOTENCY_KEY_REQUIRED"),
        },
        invalidKey: {
          value: errorExample("IDEMPOTENCY_KEY_INVALID"),
        },
        keyReuse: {
          value: errorExample("IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD"),
        },
      },
    },
  })
  @ApiConflictResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("IDEMPOTENCY_IN_PROGRESS"),
    },
  })
  @ApiForbiddenResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_VERIFIED"),
    },
  })
  @ApiServiceUnavailableResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("FX_UNAVAILABLE"),
    },
  })
  @ApiNotFoundResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_FOUND"),
    },
  })
  async convert(
    @CurrentUser() user: AuthUser,
    @Body() dto: ConvertDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ConvertResponseDto> {
    const requestHash = this.idempotencyService.computeRequestHash({
      userId: user.userId,
      endpoint: "wallet:convert",
      payload: JSON.stringify(dto),
    });

    const { record, isNew } = await this.idempotencyService.startOrGet({
      userId: user.userId,
      key: idempotencyKey,
      endpoint: "wallet:convert",
      requestHash,
    });

    if (!isNew) {
      return this.idempotencyService.handleExisting<ConvertResponseDto>({
        record,
      });
    }

    try {
      const result = await this.walletService.convert({
        userId: user.userId,
        fromCurrency: dto.fromCurrency as CurrencyCode,
        toCurrency: dto.toCurrency as CurrencyCode,
        amountMinor: dto.amountMinor,
      });
      const response = {
        fromCurrency: dto.fromCurrency as CurrencyCode,
        toCurrency: dto.toCurrency as CurrencyCode,
        fromBalanceMinor: result.fromBalanceMinor,
        toBalanceMinor: result.toBalanceMinor,
        rateUsed: result.rateUsed,
      };
      await this.idempotencyService.markCompleted({
        recordId: record.id,
        responseBody: JSON.stringify(response),
        responseStatus: 200,
      });
      return response;
    } catch (error) {
      await this.idempotencyService.markFailed({
        recordId: record.id,
        responseBody: JSON.stringify({
          message: "Failed",
          error: "Bad Request",
          statusCode: 400,
        }),
        responseStatus: 400,
      });
      throw error;
    }
  }

  @Post("trade")
  @HttpCode(200)
  @ApiOkResponse({ type: TradeResponseDto })
  @ApiHeader({
    name: "Idempotency-Key",
    required: true,
    example: "8b8a24a7-1c52-40c3-8f1f-204c8d971e52",
  })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  @ApiBadRequestResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      examples: {
        insufficient: {
          value: errorExample("INSUFFICIENT_BALANCE"),
        },
        counterpartyInsufficient: {
          value: errorExample("COUNTERPARTY_INSUFFICIENT"),
        },
        tooSmall: {
          value: errorExample("AMOUNT_TOO_SMALL_TRADE"),
        },
        selfTrade: {
          value: errorExample("CANNOT_TRADE_SELF"),
        },
        sameCurrency: {
          value: errorExample("CURRENCIES_MUST_DIFFERENT"),
        },
        missingKey: {
          value: errorExample("IDEMPOTENCY_KEY_REQUIRED"),
        },
        invalidKey: {
          value: errorExample("IDEMPOTENCY_KEY_INVALID"),
        },
        keyReuse: {
          value: errorExample("IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD"),
        },
      },
    },
  })
  @ApiConflictResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("IDEMPOTENCY_IN_PROGRESS"),
    },
  })
  @ApiForbiddenResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("BOTH_USERS_NOT_VERIFIED"),
    },
  })
  @ApiServiceUnavailableResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("FX_UNAVAILABLE"),
    },
  })
  @ApiNotFoundResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_FOUND"),
    },
  })
  async trade(
    @CurrentUser() user: AuthUser,
    @Body() dto: TradeDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<TradeResponseDto> {
    const requestHash = this.idempotencyService.computeRequestHash({
      userId: user.userId,
      endpoint: "wallet:trade",
      payload: JSON.stringify(dto),
    });

    const { record, isNew } = await this.idempotencyService.startOrGet({
      userId: user.userId,
      key: idempotencyKey,
      endpoint: "wallet:trade",
      requestHash,
    });

    if (!isNew) {
      return this.idempotencyService.handleExisting<TradeResponseDto>({
        record,
      });
    }

    try {
      const response = await this.tradesService.trade({
        userId: user.userId,
        counterpartyUserId: dto.counterpartyUserId,
        fromCurrency: dto.fromCurrency as CurrencyCode,
        toCurrency: dto.toCurrency as CurrencyCode,
        amountMinor: dto.amountMinor,
      });
      await this.idempotencyService.markCompleted({
        recordId: record.id,
        responseBody: JSON.stringify(response),
        responseStatus: 200,
      });
      return response;
    } catch (error) {
      await this.idempotencyService.markFailed({
        recordId: record.id,
        responseBody: JSON.stringify({
          message: "Failed",
          error: "Bad Request",
          statusCode: 400,
        }),
        responseStatus: 400,
      });
      throw error;
    }
  }
}
