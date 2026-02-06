import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { WalletBalanceEntity } from "./wallet-balance.entity";
import { TransactionEntity } from "../transactions/transaction.entity";
import {
  TransactionStatus,
  TransactionType,
  CurrencyCode,
} from "../common/enums";
import {
  parseBigInt,
  toStringAmount,
  multiplyAmountByRate,
} from "../common/money";
import { requireNotNull, throwAppError } from "../common/errors";
import { FxService } from "../fx/fx.service";
import { UsersService } from "../users/users.service";

@Injectable()
export class WalletService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(WalletBalanceEntity)
    private readonly walletRepo: Repository<WalletBalanceEntity>,
    @InjectRepository(TransactionEntity)
    private readonly txRepo: Repository<TransactionEntity>,
    private readonly fxService: FxService,
    private readonly usersService: UsersService,
  ) {}

  async getBalances(input: { userId: string }): Promise<WalletBalanceEntity[]> {
    await this.ensureVerified({ userId: input.userId });
    return this.walletRepo.find({ where: { userId: input.userId } });
  }

  async fund(input: {
    userId: string;
    currency: CurrencyCode;
    amountMinor: string;
  }): Promise<{ balanceMinor: string }> {
    await this.ensureVerified({ userId: input.userId });

    const amount = parseBigInt({
      value: input.amountMinor,
      fieldName: "amountMinor",
    });

    return this.dataSource.transaction(async (manager) => {
      const walletRepo = manager.getRepository(WalletBalanceEntity);
      const txRepo = manager.getRepository(TransactionEntity);

      const balance = await this.getOrCreateBalance({
        walletRepo,
        userId: input.userId,
        currency: input.currency,
        lock: true,
      });

      const newBalance = BigInt(balance.balanceMinor) + amount;
      balance.balanceMinor = toStringAmount(newBalance);
      await walletRepo.save(balance);

      const tx = txRepo.create({
        userId: input.userId,
        type: TransactionType.FUND,
        status: TransactionStatus.COMPLETED,
        fromCurrency: null,
        toCurrency: input.currency,
        amountMinor: input.amountMinor,
        rateUsed: null,
        relatedTradeId: null,
        metadata: null,
      });

      await txRepo.save(tx);

      return { balanceMinor: balance.balanceMinor };
    });
  }

  async convert(input: {
    userId: string;
    fromCurrency: CurrencyCode;
    toCurrency: CurrencyCode;
    amountMinor: string;
  }): Promise<{
    fromBalanceMinor: string;
    toBalanceMinor: string;
    rateUsed: string;
  }> {
    await this.ensureVerified({ userId: input.userId });

    if (input.fromCurrency === input.toCurrency) {
      throwAppError("CURRENCIES_MUST_DIFFERENT");
    }

    const amount = parseBigInt({
      value: input.amountMinor,
      fieldName: "amountMinor",
    });
    const rate = await this.fxService.getRate({
      base: input.fromCurrency,
      quote: input.toCurrency,
    });

    const converted = multiplyAmountByRate({
      amountMinor: amount,
      rateText: rate,
    });
    if (converted === 0n) {
      throwAppError("AMOUNT_TOO_SMALL_CONVERT");
    }

    return this.dataSource.transaction(async (manager) => {
      const walletRepo = manager.getRepository(WalletBalanceEntity);
      const txRepo = manager.getRepository(TransactionEntity);

      const fromBalance = await this.getOrCreateBalance({
        walletRepo,
        userId: input.userId,
        currency: input.fromCurrency,
        lock: true,
      });
      const toBalance = await this.getOrCreateBalance({
        walletRepo,
        userId: input.userId,
        currency: input.toCurrency,
        lock: true,
      });

      if (BigInt(fromBalance.balanceMinor) < amount) {
        throwAppError("INSUFFICIENT_BALANCE");
      }

      fromBalance.balanceMinor = toStringAmount(
        BigInt(fromBalance.balanceMinor) - amount,
      );
      toBalance.balanceMinor = toStringAmount(
        BigInt(toBalance.balanceMinor) + converted,
      );

      await walletRepo.save([fromBalance, toBalance]);

      const outTx = txRepo.create({
        userId: input.userId,
        type: TransactionType.CONVERT_OUT,
        status: TransactionStatus.COMPLETED,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        amountMinor: input.amountMinor,
        rateUsed: rate,
        relatedTradeId: null,
        metadata: null,
      });

      const inTx = txRepo.create({
        userId: input.userId,
        type: TransactionType.CONVERT_IN,
        status: TransactionStatus.COMPLETED,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        amountMinor: toStringAmount(converted),
        rateUsed: rate,
        relatedTradeId: null,
        metadata: null,
      });

      await txRepo.save([outTx, inTx]);

      return {
        fromBalanceMinor: fromBalance.balanceMinor,
        toBalanceMinor: toBalance.balanceMinor,
        rateUsed: rate,
      };
    });
  }

  private async getOrCreateBalance(input: {
    walletRepo: Repository<WalletBalanceEntity>;
    userId: string;
    currency: CurrencyCode;
    lock: boolean;
  }): Promise<WalletBalanceEntity> {
    const existing = await input.walletRepo.findOne({
      where: { userId: input.userId, currency: input.currency },
      lock: input.lock ? { mode: "pessimistic_write" } : undefined,
    });

    if (existing) {
      return existing;
    }

    const created = input.walletRepo.create({
      userId: input.userId,
      currency: input.currency,
      balanceMinor: "0",
    });
    return input.walletRepo.save(created);
  }

  private async ensureVerified(input: { userId: string }): Promise<void> {
    const user = requireNotNull({
      value: await this.usersService.findById(input.userId),
      key: "USER_NOT_FOUND",
    });
    if (!user.isVerified) {
      throwAppError("USER_NOT_VERIFIED");
    }
  }
}
