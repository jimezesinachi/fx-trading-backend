import * as request from "supertest";
import { INestApplication } from "@nestjs/common";
import { DataSource } from "typeorm";
import { bootstrapTestApp, clearDatabase } from "./test-helpers";

describe("FX E2E", () => {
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

  it("returns FX rate for authorized user", async () => {
    const email = "fx@example.com";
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

    const rateRes = await request(app.getHttpServer())
      .get("/fx/rates")
      .query({ base: "NGN", quote: "USD" })
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(rateRes.body.rate).toBeDefined();
  });
});
