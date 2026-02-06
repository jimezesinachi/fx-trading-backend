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

const idempotencyKey = (): string => "8b8a24a7-1c52-40c3-8f1f-204c8d971e52";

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

describe("Wallet E2E", () => {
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

  it("funds wallet and returns balances", async () => {
    const email = "wallet1@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", idempotencyKey())
      .send({ currency: "NGN", amountMinor: "1000" })
      .expect(200);

    const walletRes = await request(app.getHttpServer())
      .get("/wallet")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(walletRes.body.balances).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ currency: "NGN", balanceMinor: "1000" }),
      ]),
    );
  });

  it("rejects convert that is too small", async () => {
    const email = "wallet2@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e53")
      .send({ currency: "NGN", amountMinor: "5" })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post("/wallet/convert")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e54")
      .send({ fromCurrency: "NGN", toCurrency: "USD", amountMinor: "5" })
      .expect(400);

    expectErrorShape(res.body);
  });

  it("rejects missing idempotency key", async () => {
    const email = "wallet3@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    const res = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .send({ currency: "NGN", amountMinor: "1000" })
      .expect(400);

    expectErrorShape(res.body);
  });

  it("rejects invalid idempotency key on fund", async () => {
    const email = "wallet4@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    const res = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "c7b8a3f2-5e9d-4a6b-9f21-1d4e8c0a7b3g")
      .send({ currency: "NGN", amountMinor: "1000" })
      .expect(400);

    expectErrorShape(res.body);
  });

  it("rejects invalid idempotency key on convert", async () => {
    const email = "wallet5@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", idempotencyKey())
      .send({ currency: "NGN", amountMinor: "1000" })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post("/wallet/convert")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "c7b8a3f2-5e9d-4a6b-9f21-1d4e8c0a7b3g")
      .send({ fromCurrency: "NGN", toCurrency: "USD", amountMinor: "100" })
      .expect(400);

    expectErrorShape(res.body);
  });

  it("rejects zero amount on fund", async () => {
    const email = "wallet6@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    const res = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e68")
      .send({ currency: "NGN", amountMinor: "0" })
      .expect(400);

    expectErrorShape(res.body);
  });

  it("rejects amount beyond bigint on fund", async () => {
    const email = "wallet7@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    const token = await registerAndVerify(
      app,
      email,
      password,
      mailer.lastOtp as string,
    );

    const res = await request(app.getHttpServer())
      .post("/wallet/fund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "8b8a24a7-1c52-40c3-8f1f-204c8d971e69")
      .send({ currency: "NGN", amountMinor: "9223372036854775808" })
      .expect(400);

    expectErrorShape(res.body);
  });
});
