import * as request from "supertest";
import { INestApplication } from "@nestjs/common";
import { DataSource } from "typeorm";
import { bootstrapTestApp, clearDatabase } from "./test-helpers";

const uuidKey = (): string => "8b8a24a7-1c52-40c3-8f1f-204c8d971e52";

describe("Wallet Idempotency E2E", () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let mailer: { lastOtp: string | null };

  beforeAll(async () => {
    const setup = await bootstrapTestApp();
    app = setup.app;
    dataSource = setup.dataSource;
    mailer = setup.mailer;
  });

  beforeEach(async () => {
    await clearDatabase(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it("replays response on repeated fund with same idempotency key", async () => {
    const email = "wallet@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const otp = mailer.lastOtp as string;

    const verifyRes = await request(app.getHttpServer())
      .post("/auth/verify")
      .send({ email, otp })
      .expect(200);

    const token = verifyRes.body.accessToken as string;

    const fundPayload = { currency: "NGN", amountMinor: "1000" };

    const first = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", uuidKey())
      .send(fundPayload)
      .expect(200);

    const second = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", uuidKey())
      .send(fundPayload)
      .expect(200);

    expect(second.body).toEqual(first.body);
  });
});
