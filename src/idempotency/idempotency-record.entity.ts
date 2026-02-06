import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";

export type IdempotencyStatus = "IN_PROGRESS" | "COMPLETED" | "FAILED";

@Entity("idempotency_records")
@Index(["userId", "key", "endpoint"], { unique: true })
export class IdempotencyRecordEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  userId!: string;

  @Column({ type: "varchar", length: 128 })
  key!: string;

  @Column({ type: "varchar", length: 64 })
  endpoint!: string;

  @Column({ type: "varchar", length: 128 })
  requestHash!: string;

  @Column({ type: "varchar", length: 32 })
  status!: IdempotencyStatus;

  @Column({ type: "jsonb", nullable: true })
  responseBody!: string | null;

  @Column({ type: "int", nullable: true })
  responseStatus!: number | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
