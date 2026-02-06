import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from "typeorm";
import { CurrencyCode } from "../common/enums";

@Entity("trades")
export class TradeEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  userFromId!: string;

  @Column({ type: "uuid" })
  userToId!: string;

  @Column({ type: "varchar", length: 3 })
  fromCurrency!: CurrencyCode;

  @Column({ type: "varchar", length: 3 })
  toCurrency!: CurrencyCode;

  @Column({ type: "bigint" })
  fromAmountMinor!: string;

  @Column({ type: "bigint" })
  toAmountMinor!: string;

  @Column({ type: "decimal", precision: 18, scale: 8 })
  rateUsed!: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
