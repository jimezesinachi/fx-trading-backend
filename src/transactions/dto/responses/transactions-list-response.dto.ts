import { ApiProperty } from "@nestjs/swagger";
import { TransactionResponseDto } from "./transaction-response.dto";

export class TransactionsListResponseDto {
  @ApiProperty({ type: [TransactionResponseDto] })
  items!: TransactionResponseDto[];

  @ApiProperty({ example: 2 })
  total!: number;
}
