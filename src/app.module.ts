import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { loadConfig } from "./config/configuration";
import { validateConfig } from "./config/validation";
import { UserEntity } from "./users/user.entity";
import { OtpVerificationEntity } from "./auth/otp-verification.entity";
import { WalletBalanceEntity } from "./wallet/wallet-balance.entity";
import { TransactionEntity } from "./transactions/transaction.entity";
import { TradeEntity } from "./trades/trade.entity";
import { UsersModule } from "./users/users.module";
import { AuthModule } from "./auth/auth.module";
import { WalletModule } from "./wallet/wallet.module";
import { FxModule } from "./fx/fx.module";
import { TransactionsModule } from "./transactions/transactions.module";
import { TradesModule } from "./trades/trades.module";
import { MailerModule } from "./mailer/mailer.module";
import { IdempotencyModule } from "./idempotency/idempotency.module";
import { IdempotencyRecordEntity } from "./idempotency/idempotency-record.entity";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        () => {
          const config = loadConfig();
          validateConfig(config);
          return { app: config };
        },
      ],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: "postgres",
        url: process.env.DATABASE_URL,
        entities: [
          UserEntity,
          OtpVerificationEntity,
          WalletBalanceEntity,
          TransactionEntity,
          TradeEntity,
          IdempotencyRecordEntity,
        ],
        synchronize: true,
      }),
    }),
    UsersModule,
    AuthModule,
    WalletModule,
    FxModule,
    TransactionsModule,
    TradesModule,
    MailerModule,
    IdempotencyModule,
  ],
})
export class AppModule {}
