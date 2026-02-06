import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from "@nestjs/swagger";
import { TransactionsService } from "./transactions.service";
import { TransactionsQueryDto } from "./dto/transactions-query.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { TransactionEntity } from "./transaction.entity";
import { TransactionsListResponseDto } from "./dto/responses/transactions-list-response.dto";
import { TransactionResponseDto } from "./dto/responses/transaction-response.dto";
import { ErrorResponseDto } from "../common/dto/error-response.dto";
import { errorExample } from "../common/errors";

@Controller("transactions")
@UseGuards(JwtAuthGuard)
@ApiTags("transactions")
@ApiBearerAuth()
@ApiExtraModels(ErrorResponseDto)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  @ApiOkResponse({ type: TransactionsListResponseDto })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: TransactionsQueryDto,
  ): Promise<TransactionsListResponseDto> {
    const result = await this.transactionsService.listForUser({
      userId: user.userId,
      query,
    });
    return { items: result.items.map(this.toResponseDto), total: result.total };
  }

  private toResponseDto(entity: TransactionEntity): TransactionResponseDto {
    return {
      id: entity.id,
      userId: entity.userId,
      type: entity.type,
      status: entity.status,
      fromCurrency: entity.fromCurrency,
      toCurrency: entity.toCurrency,
      amountMinor: entity.amountMinor,
      rateUsed: entity.rateUsed,
      relatedTradeId: entity.relatedTradeId,
      metadata: entity.metadata,
      createdAt: entity.createdAt,
    };
  }
}
