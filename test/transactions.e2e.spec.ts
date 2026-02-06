import * as request from "supertest";
import { INestApplication } from "@nestjs/common";
import { DataSource } from "typeorm";
import { bootstrapTestApp, clearDatabase } from "./test-helpers";

describe("Transactions E2E", () => {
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

  it("lists transactions", async () => {
    const email = "tx@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const verifyRes = await request(app.getHttpServer())
      .post("/auth/verify")
      .send({ email, otp: mailer.lastOtp })
      .expect(200);

    const token = verifyRes.body.accessToken as string;

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e59")
      .send({ currency: "NGN", amountMinor: "1000" })
      .expect(200);

    const listRes = await request(app.getHttpServer())
      .get("/transactions")
      .set("Authorization", `Bearer ${token}`)
      .query({ page: 1, pageSize: 20 })
      .expect(200);

    expect(listRes.body.total).toBeGreaterThan(0);
  });
});
