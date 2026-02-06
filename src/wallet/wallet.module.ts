import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WalletBalanceEntity } from "./wallet-balance.entity";
import { WalletService } from "./wallet.service";
import { WalletController } from "./wallet.controller";
import { TransactionEntity } from "../transactions/transaction.entity";
import { FxModule } from "../fx/fx.module";
import { UsersModule } from "../users/users.module";
import { TradesModule } from "../trades/trades.module";
import { IdempotencyModule } from "../idempotency/idempotency.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([WalletBalanceEntity, TransactionEntity]),
    FxModule,
    UsersModule,
    TradesModule,
    IdempotencyModule,
  ],
  providers: [WalletService],
  controllers: [WalletController],
  exports: [WalletService],
})
export class WalletModule {}
