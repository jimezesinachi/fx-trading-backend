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

const registerAndVerify = async (
  app: INestApplication,
  email: string,
  password: string,
  otp: string,
): Promise<string> => {
  const verifyRes = await request(app.getHttpServer())
    .post("/auth/verify")
    .send({ email, otp })
    .expect(200);

  return verifyRes.body.accessToken as string;
};

describe("Trade E2E", () => {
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

  it("trades between two verified users", async () => {
    const emailA = "tradea@example.com";
    const emailB = "tradeb@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email: emailA, password })
      .expect(201);
    const tokenA = await registerAndVerify(
      app,
      emailA,
      password,
      mailer.lastOtp as string,
    );

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email: emailB, password })
      .expect(201);
    const tokenB = await registerAndVerify(
      app,
      emailB,
      password,
      mailer.lastOtp as string,
    );

    const userB = await request(app.getHttpServer())
      .get("/users/me")
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(200);

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${tokenA}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e56")
      .send({ currency: "NGN", amountMinor: "100000" })
      .expect(200);

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${tokenB}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e57")
      .send({ currency: "USD", amountMinor: "1000" })
      .expect(200);

    const tradeRes = await request(app.getHttpServer())
      .post("/wallet/trade")
      .set("Authorization", `Bearer ${tokenA}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e58")
      .send({
        counterpartyUserId: userB.body.id,
        fromCurrency: "NGN",
        toCurrency: "USD",
        amountMinor: "100000",
      })
      .expect(200);

    expect(tradeRes.body.rateUsed).toBeDefined();
    expect(tradeRes.body.fromAmountMinor).toBe("100000");
  });

  it("rejects invalid idempotency key on trade", async () => {
    const emailA = "tradec@example.com";
    const emailB = "traded@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email: emailA, password })
      .expect(201);
    const tokenA = await registerAndVerify(
      app,
      emailA,
      password,
      mailer.lastOtp as string,
    );

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email: emailB, password })
      .expect(201);
    const tokenB = await registerAndVerify(
      app,
      emailB,
      password,
      mailer.lastOtp as string,
    );

    const userB = await request(app.getHttpServer())
      .get("/users/me")
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(200);

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${tokenA}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e66")
      .send({ currency: "NGN", amountMinor: "100000" })
      .expect(200);

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${tokenB}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e67")
      .send({ currency: "USD", amountMinor: "1000" })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post("/wallet/trade")
      .set("Authorization", `Bearer ${tokenA}`)
      .set("Idempotency-Key", "c7b8a3f2-5e9d-4a6b-9f21-1d4e8c0a7b3g")
      .send({
        counterpartyUserId: userB.body.id,
        fromCurrency: "NGN",
        toCurrency: "USD",
        amountMinor: "100000",
      })
      .expect(400);

    expectErrorShape(res.body);
  });
});
