import { IsEnum, IsInt, IsOptional, Min } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { TransactionStatus, TransactionType } from "../../common/enums";

export class TransactionsQueryDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @ApiPropertyOptional({ example: 1 })
  page!: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  @ApiPropertyOptional({ example: 20 })
  pageSize!: number;

  @IsOptional()
  @IsEnum(TransactionType)
  @ApiPropertyOptional({ enum: TransactionType })
  type?: TransactionType;

  @IsOptional()
  @IsEnum(TransactionStatus)
  @ApiPropertyOptional({ enum: TransactionStatus })
  status?: TransactionStatus;
}
