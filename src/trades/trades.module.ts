import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TradeEntity } from "./trade.entity";
import { TradesService } from "./trades.service";
import { WalletBalanceEntity } from "../wallet/wallet-balance.entity";
import { TransactionEntity } from "../transactions/transaction.entity";
import { FxModule } from "../fx/fx.module";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TradeEntity,
      WalletBalanceEntity,
      TransactionEntity,
    ]),
    FxModule,
    UsersModule,
  ],
  providers: [TradesService],
  exports: [TradesService],
})
export class TradesModule {}
