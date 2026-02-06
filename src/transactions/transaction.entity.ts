import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from "typeorm";
import {
  TransactionStatus,
  TransactionType,
  CurrencyCode,
} from "../common/enums";

@Entity("transactions")
export class TransactionEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  userId!: string;

  @Column({ type: "varchar", length: 32 })
  type!: TransactionType;

  @Column({ type: "varchar", length: 32 })
  status!: TransactionStatus;

  @Column({ type: "varchar", length: 3, nullable: true })
  fromCurrency!: CurrencyCode | null;

  @Column({ type: "varchar", length: 3, nullable: true })
  toCurrency!: CurrencyCode | null;

  @Column({ type: "bigint" })
  amountMinor!: string;

  @Column({ type: "decimal", precision: 18, scale: 8, nullable: true })
  rateUsed!: string | null;

  @Column({ type: "uuid", nullable: true })
  relatedTradeId!: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, string> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
