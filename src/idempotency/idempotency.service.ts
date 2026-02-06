import { Injectable, HttpException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { createHash } from "crypto";
import { IdempotencyRecordEntity } from "./idempotency-record.entity";
import { errorExample, throwAppError } from "../common/errors";

@Injectable()
export class IdempotencyService {
  constructor(
    @InjectRepository(IdempotencyRecordEntity)
    private readonly repo: Repository<IdempotencyRecordEntity>,
  ) {}

  validateKey(input: { key: string | undefined }): void {
    const key = input.key;
    if (!key || key.trim().length < 16) {
      throwAppError("IDEMPOTENCY_KEY_REQUIRED");
    }
  }

  computeRequestHash(input: {
    payload: string;
    userId: string;
    endpoint: string;
  }): string {
    const normalized = JSON.stringify({
      userId: input.userId,
      endpoint: input.endpoint,
      payload: input.payload,
    });
    return createHash("sha256").update(normalized).digest("hex");
  }

  async startOrGet(input: {
    userId: string;
    key: string;
    endpoint: string;
    requestHash: string;
  }): Promise<{ record: IdempotencyRecordEntity; isNew: boolean }> {
    const existing = await this.repo.findOne({
      where: { userId: input.userId, key: input.key, endpoint: input.endpoint },
    });

    if (existing) {
      if (existing.requestHash !== input.requestHash) {
        throwAppError("IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD");
      }
      return { record: existing, isNew: false };
    }

    const created = this.repo.create({
      userId: input.userId,
      key: input.key,
      endpoint: input.endpoint,
      requestHash: input.requestHash,
      status: "IN_PROGRESS",
    });

    try {
      const saved = await this.repo.save(created);
      return { record: saved, isNew: true };
    } catch (error) {
      // Handle potential race condition on unique constraint
      const raced = await this.repo.findOne({
        where: {
          userId: input.userId,
          key: input.key,
          endpoint: input.endpoint,
        },
      });
      if (!raced) {
        throw error;
      }
      if (raced.requestHash !== input.requestHash) {
        throwAppError("IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD");
      }
      return { record: raced, isNew: false };
    }
  }

  handleExisting<T>(input: { record: IdempotencyRecordEntity }): never | T {
    if (input.record.status === "IN_PROGRESS") {
      throwAppError("IDEMPOTENCY_IN_PROGRESS");
    }
    if (input.record.status === "FAILED") {
      const status = input.record.responseStatus ?? 400;
      const body =
        input.record.responseBody ??
        JSON.stringify({
          ...errorExample("IDEMPOTENCY_KEY_REUSE_DIFFERENT_PAYLOAD"),
          statusCode: status,
        });
      throw new HttpException(JSON.parse(body), status);
    }
    const body = input.record.responseBody ?? "{}";
    return JSON.parse(body) as T;
  }

  async markCompleted(input: {
    recordId: string;
    responseBody: string;
    responseStatus: number;
  }): Promise<void> {
    await this.repo.update(
      { id: input.recordId },
      {
        status: "COMPLETED",
        responseBody: input.responseBody,
        responseStatus: input.responseStatus,
      },
    );
  }

  async markFailed(input: {
    recordId: string;
    responseBody: string;
    responseStatus: number;
  }): Promise<void> {
    await this.repo.update(
      { id: input.recordId },
      {
        status: "FAILED",
        responseBody: input.responseBody,
        responseStatus: input.responseStatus,
      },
    );
  }
}
