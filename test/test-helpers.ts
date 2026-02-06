import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DataSource } from "typeorm";
import { AppModule } from "../src/app.module";
import { MailerService } from "../src/mailer/mailer.service";
import { FxService } from "../src/fx/fx.service";
import { UserEntity } from "../src/users/user.entity";
import { OtpVerificationEntity } from "../src/auth/otp-verification.entity";
import { WalletBalanceEntity } from "../src/wallet/wallet-balance.entity";
import { TransactionEntity } from "../src/transactions/transaction.entity";
import { TradeEntity } from "../src/trades/trade.entity";
import { IdempotencyRecordEntity } from "../src/idempotency/idempotency-record.entity";

class MockMailerService {
  lastOtp: string | null = null;
  lastEmail: string | null = null;

  async sendOtp(input: { email: string; otp: string }): Promise<void> {
    this.lastOtp = input.otp;
    this.lastEmail = input.email;
  }
}

class MockFxService {
  async getRate(input: { base: string; quote: string }): Promise<string> {
    if (input.base === input.quote) {
      return "1";
    }
    return "0.001";
  }
}

export const bootstrapTestApp = async (): Promise<{
  app: INestApplication;
  dataSource: DataSource;
  mailer: MockMailerService;
}> => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(MailerService)
    .useClass(MockMailerService)
    .overrideProvider(FxService)
    .useClass(MockFxService)
    .compile();

  const app = moduleRef.createNestApplication();
  await app.init();

  const dataSource = app.get(DataSource);
  const mailer = app.get(MailerService) as MockMailerService;

  return { app, dataSource, mailer };
};

export const clearDatabase = async (dataSource: DataSource): Promise<void> => {
  const repositories = [
    dataSource.getRepository(TransactionEntity),
    dataSource.getRepository(TradeEntity),
    dataSource.getRepository(WalletBalanceEntity),
    dataSource.getRepository(OtpVerificationEntity),
    dataSource.getRepository(IdempotencyRecordEntity),
    dataSource.getRepository(UserEntity),
  ];

  for (const repo of repositories) {
    await repo.clear();
  }
};
