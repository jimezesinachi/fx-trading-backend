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

describe("Users E2E", () => {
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

  it("returns current user profile", async () => {
    const email = "me@example.com";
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

    const meRes = await request(app.getHttpServer())
      .get("/users/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(meRes.body.email).toBe(email);
    expect(meRes.body.id).toBeDefined();
    expect(meRes.body.isVerified).toBe(true);
  });

  it("rejects missing token", async () => {
    const res = await request(app.getHttpServer()).get("/users/me").expect(401);

    expectErrorShape(res.body);
  });
});
