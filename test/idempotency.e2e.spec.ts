import * as request from "supertest";
import { INestApplication } from "@nestjs/common";
import { DataSource } from "typeorm";
import { bootstrapTestApp, clearDatabase } from "./test-helpers";

const expectErrorShape = (body: {
  message: unknown;
  error?: unknown;
  statusCode: unknown;
}): void => {
  expect(body).toHaveProperty("message");
  expect(body).toHaveProperty("statusCode");
};

describe("Idempotency E2E", () => {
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

  it("rejects same key with different payload", async () => {
    const email = "idem@example.com";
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
    const key = "8b8a24a7-1c52-40c3-8f1f-204c8d971e60";

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", key)
      .send({ currency: "NGN", amountMinor: "1000" })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", key)
      .send({ currency: "NGN", amountMinor: "2000" })
      .expect(400);

    expectErrorShape(res.body);
  });

  it("rejects same key with different payload on convert", async () => {
    const email = "idem2@example.com";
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
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e61")
      .send({ currency: "NGN", amountMinor: "100000" })
      .expect(200);

    const key = "8b8a24a7-1c52-40c3-8f1f-204c8d971e62";

    await request(app.getHttpServer())
      .post("/wallet/convert")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", key)
      .send({ fromCurrency: "NGN", toCurrency: "USD", amountMinor: "100000" })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post("/wallet/convert")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", key)
      .send({ fromCurrency: "NGN", toCurrency: "USD", amountMinor: "200000" })
      .expect(400);

    expectErrorShape(res.body);
  });
});
