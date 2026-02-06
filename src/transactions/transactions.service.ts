import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TransactionEntity } from "./transaction.entity";
import { TransactionsQueryDto } from "./dto/transactions-query.dto";

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly txRepo: Repository<TransactionEntity>,
  ) {}

  async listForUser(input: {
    userId: string;
    query: TransactionsQueryDto;
  }): Promise<{ items: TransactionEntity[]; total: number }> {
    const { page, pageSize, type, status } = input.query;
    const qb = this.txRepo
      .createQueryBuilder("t")
      .where("t.userId = :userId", { userId: input.userId });
    if (type) {
      qb.andWhere("t.type = :type", { type });
    }
    if (status) {
      qb.andWhere("t.status = :status", { status });
    }
    qb.orderBy("t.createdAt", "DESC")
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }
}
