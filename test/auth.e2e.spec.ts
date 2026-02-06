import * as request from "supertest";
import { INestApplication } from "@nestjs/common";
import { DataSource } from "typeorm";
import { bootstrapTestApp, clearDatabase } from "./test-helpers";

describe("Auth E2E", () => {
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

  it("registers and verifies a user", async () => {
    const email = "user1@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    expect(mailer.lastOtp).toBeTruthy();

    const verifyRes = await request(app.getHttpServer())
      .post("/auth/verify")
      .send({ email, otp: mailer.lastOtp })
      .expect(200);

    expect(verifyRes.body.accessToken).toBeDefined();
  });

  it("rejects login for unverified user and resends OTP", async () => {
    const email = "user2@example.com";
    const password = "strong-password";

    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email, password })
      .expect(201);

    await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email, password })
      .expect(403);

    expect(mailer.lastOtp).toBeTruthy();
  });
});
