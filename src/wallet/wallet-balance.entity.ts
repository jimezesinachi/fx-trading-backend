import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { CurrencyCode } from "../common/enums";

@Entity("wallet_balances")
@Index(["userId", "currency"], { unique: true })
export class WalletBalanceEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  userId!: string;

  @Column({ type: "varchar", length: 3 })
  currency!: CurrencyCode;

  @Column({ type: "bigint", default: "0" })
  balanceMinor!: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
