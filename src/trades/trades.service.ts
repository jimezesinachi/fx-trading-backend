import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { TradeEntity } from "./trade.entity";
import { WalletBalanceEntity } from "../wallet/wallet-balance.entity";
import { TransactionEntity } from "../transactions/transaction.entity";
import {
  CurrencyCode,
  TransactionStatus,
  TransactionType,
} from "../common/enums";
import {
  parseBigInt,
  toStringAmount,
  multiplyAmountByRate,
} from "../common/money";
import { requireNotNull, throwAppError } from "../common/errors";
import { FxService } from "../fx/fx.service";
import { UsersService } from "../users/users.service";

interface BalanceKey {
  userId: string;
  currency: CurrencyCode;
}

@Injectable()
export class TradesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(TradeEntity)
    private readonly tradeRepo: Repository<TradeEntity>,
    @InjectRepository(WalletBalanceEntity)
    private readonly walletRepo: Repository<WalletBalanceEntity>,
    @InjectRepository(TransactionEntity)
    private readonly txRepo: Repository<TransactionEntity>,
    private readonly fxService: FxService,
    private readonly usersService: UsersService,
  ) {}

  async trade(input: {
    userId: string;
    counterpartyUserId: string;
    fromCurrency: CurrencyCode;
    toCurrency: CurrencyCode;
    amountMinor: string;
  }): Promise<{
    rateUsed: string;
    fromAmountMinor: string;
    toAmountMinor: string;
  }> {
    if (input.fromCurrency === input.toCurrency) {
      throwAppError("CURRENCIES_MUST_DIFFERENT");
    }
    if (input.userId === input.counterpartyUserId) {
      throwAppError("CANNOT_TRADE_SELF");
    }

    const amount = parseBigInt({
      value: input.amountMinor,
      fieldName: "amountMinor",
    });
    const rate = await this.fxService.getRate({
      base: input.fromCurrency,
      quote: input.toCurrency,
    });
    const counterAmount = multiplyAmountByRate({
      amountMinor: amount,
      rateText: rate,
    });
    if (counterAmount === 0n) {
      throwAppError("AMOUNT_TOO_SMALL_TRADE");
    }

    return this.dataSource.transaction(async (manager) => {
      const walletRepo = manager.getRepository(WalletBalanceEntity);
      const txRepo = manager.getRepository(TransactionEntity);
      const tradeRepo = manager.getRepository(TradeEntity);

      const user = requireNotNull({
        value: await this.usersService.findById(input.userId),
        key: "USER_NOT_FOUND",
      });
      const counterparty = requireNotNull({
        value: await this.usersService.findById(input.counterpartyUserId),
        key: "USER_NOT_FOUND",
      });
      if (!user.isVerified || !counterparty.isVerified) {
        throwAppError("BOTH_USERS_NOT_VERIFIED");
      }

      const balanceKeys: BalanceKey[] = [
        { userId: input.userId, currency: input.fromCurrency },
        { userId: input.counterpartyUserId, currency: input.toCurrency },
        { userId: input.userId, currency: input.toCurrency },
        { userId: input.counterpartyUserId, currency: input.fromCurrency },
      ];

      // deterministic ordering to reduce deadlock risk
      balanceKeys.sort((a, b) => {
        if (a.userId === b.userId) {
          return a.currency.localeCompare(b.currency);
        }
        return a.userId.localeCompare(b.userId);
      });

      const balances = new Map<string, WalletBalanceEntity>();
      for (const key of balanceKeys) {
        const balance = await this.getOrCreateBalanceForUpdate({
          walletRepo,
          userId: key.userId,
          currency: key.currency,
        });
        balances.set(`${key.userId}:${key.currency}`, balance);
      }

      const fromBalance = balances.get(`${input.userId}:${input.fromCurrency}`);
      const toBalance = balances.get(`${input.userId}:${input.toCurrency}`);
      const counterFromBalance = balances.get(
        `${input.counterpartyUserId}:${input.fromCurrency}`,
      );
      const counterToBalance = balances.get(
        `${input.counterpartyUserId}:${input.toCurrency}`,
      );

      if (
        !fromBalance ||
        !toBalance ||
        !counterFromBalance ||
        !counterToBalance
      ) {
        throw new Error("Wallet balances missing!");
      }

      if (BigInt(fromBalance.balanceMinor) < amount) {
        throwAppError("INSUFFICIENT_BALANCE");
      }
      if (BigInt(counterToBalance.balanceMinor) < counterAmount) {
        throwAppError("COUNTERPARTY_INSUFFICIENT");
      }

      fromBalance.balanceMinor = toStringAmount(
        BigInt(fromBalance.balanceMinor) - amount,
      );
      toBalance.balanceMinor = toStringAmount(
        BigInt(toBalance.balanceMinor) + counterAmount,
      );

      counterToBalance.balanceMinor = toStringAmount(
        BigInt(counterToBalance.balanceMinor) - counterAmount,
      );
      counterFromBalance.balanceMinor = toStringAmount(
        BigInt(counterFromBalance.balanceMinor) + amount,
      );

      await walletRepo.save([
        fromBalance,
        toBalance,
        counterFromBalance,
        counterToBalance,
      ]);

      const trade = tradeRepo.create({
        userFromId: input.userId,
        userToId: input.counterpartyUserId,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        fromAmountMinor: input.amountMinor,
        toAmountMinor: toStringAmount(counterAmount),
        rateUsed: rate,
      });
      await tradeRepo.save(trade);

      const userOut = txRepo.create({
        userId: input.userId,
        type: TransactionType.TRADE_OUT,
        status: TransactionStatus.COMPLETED,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        amountMinor: input.amountMinor,
        rateUsed: rate,
        relatedTradeId: trade.id,
        metadata: { counterpartyUserId: input.counterpartyUserId },
      });

      const userIn = txRepo.create({
        userId: input.userId,
        type: TransactionType.TRADE_IN,
        status: TransactionStatus.COMPLETED,
        fromCurrency: input.fromCurrency,
        toCurrency: input.toCurrency,
        amountMinor: toStringAmount(counterAmount),
        rateUsed: rate,
        relatedTradeId: trade.id,
        metadata: { counterpartyUserId: input.counterpartyUserId },
      });

      const counterOut = txRepo.create({
        userId: input.counterpartyUserId,
        type: TransactionType.TRADE_OUT,
        status: TransactionStatus.COMPLETED,
        fromCurrency: input.toCurrency,
        toCurrency: input.fromCurrency,
        amountMinor: toStringAmount(counterAmount),
        rateUsed: rate,
        relatedTradeId: trade.id,
        metadata: { counterpartyUserId: input.userId },
      });

      const counterIn = txRepo.create({
        userId: input.counterpartyUserId,
        type: TransactionType.TRADE_IN,
        status: TransactionStatus.COMPLETED,
        fromCurrency: input.toCurrency,
        toCurrency: input.fromCurrency,
        amountMinor: input.amountMinor,
        rateUsed: rate,
        relatedTradeId: trade.id,
        metadata: { counterpartyUserId: input.userId },
      });

      await txRepo.save([userOut, userIn, counterOut, counterIn]);

      return {
        rateUsed: rate,
        fromAmountMinor: input.amountMinor,
        toAmountMinor: toStringAmount(counterAmount),
      };
    });
  }

  private async getOrCreateBalanceForUpdate(input: {
    walletRepo: Repository<WalletBalanceEntity>;
    userId: string;
    currency: CurrencyCode;
  }): Promise<WalletBalanceEntity> {
    const existing = await input.walletRepo.findOne({
      where: { userId: input.userId, currency: input.currency },
      lock: { mode: "pessimistic_write" },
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
}
