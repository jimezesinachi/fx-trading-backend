import { ApiProperty } from "@nestjs/swagger";
import { WalletBalanceDto } from "./wallet-balance.dto";

export class WalletBalancesResponseDto {
  @ApiProperty({ type: [WalletBalanceDto] })
  balances!: WalletBalanceDto[];
}
