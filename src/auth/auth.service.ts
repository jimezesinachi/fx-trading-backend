import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThan, IsNull } from "typeorm";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { UsersService } from "../users/users.service";
import { OtpVerificationEntity } from "./otp-verification.entity";
import { MailerService } from "../mailer/mailer.service";
import { ConfigService } from "@nestjs/config";
import { AppConfig } from "../config/configuration";
import { requireNotNull, throwAppError } from "../common/errors";

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService<{ app: AppConfig }>,
    @InjectRepository(OtpVerificationEntity)
    private readonly otpRepo: Repository<OtpVerificationEntity>,
  ) {}

  async register(input: { email: string; password: string }): Promise<void> {
    const existing = await this.usersService.findByEmail(input.email);
    if (existing) {
      if (!existing.isVerified) {
        await this.createAndSendOtp({
          userId: existing.id,
          email: existing.email,
        });

        return;
      }

      throwAppError("EMAIL_ALREADY_REGISTERED");
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.usersService.createUser({
      email: input.email,
      passwordHash,
    });
    await this.createAndSendOtp({ userId: user.id, email: user.email });
  }

  private async createAndSendOtp(input: {
    userId: string;
    email: string;
  }): Promise<void> {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    const config = this.configService.get<AppConfig>("app");
    if (!config) {
      throw new Error("Missing config!");
    }

    const expiresAt = new Date(Date.now() + config.otpTtlMinutes * 60 * 1000);
    const record = this.otpRepo.create({
      userId: input.userId,
      otpHash,
      expiresAt,
      consumedAt: null,
    });
    await this.otpRepo.save(record);
    await this.mailerService.sendOtp({ email: input.email, otp });
  }

  async verifyOtp(input: {
    email: string;
    otp: string;
  }): Promise<{ accessToken: string }> {
    const user = requireNotNull({
      value: await this.usersService.findByEmail(input.email),
      key: "INVALID_EMAIL_OR_OTP",
    });
    const now = new Date();
    const otpRecord = requireNotNull({
      value: await this.otpRepo.findOne({
        where: {
          userId: user.id,
          consumedAt: IsNull(),
          expiresAt: MoreThan(now),
        },
        order: { createdAt: "DESC" },
      }),
      key: "OTP_EXPIRED",
    });
    if (otpRecord.expiresAt < now) {
      throwAppError("OTP_EXPIRED");
    }
    const matches = await bcrypt.compare(input.otp, otpRecord.otpHash);
    if (!matches) {
      throwAppError("INVALID_EMAIL_OR_OTP");
    }
    otpRecord.consumedAt = new Date();
    await this.otpRepo.save(otpRecord);
    await this.usersService.markVerified({ userId: user.id });
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });
    return { accessToken };
  }

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ accessToken: string }> {
    const user = requireNotNull({
      value: await this.usersService.findByEmail(input.email),
      key: "INVALID_CREDENTIALS",
    });
    const matches = await bcrypt.compare(input.password, user.passwordHash);
    if (!matches) {
      throwAppError("INVALID_CREDENTIALS");
    }
    if (!user.isVerified) {
      await this.createAndSendOtp({ userId: user.id, email: user.email });
      throwAppError("USER_NOT_VERIFIED_OTP_RESENT");
    }
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });
    return { accessToken };
  }

  async resendOtp(input: { email: string }): Promise<void> {
    const user = requireNotNull({
      value: await this.usersService.findByEmail(input.email),
      key: "EMAIL_NOT_REGISTERED",
    });
    if (user.isVerified) {
      throwAppError("USER_ALREADY_VERIFIED");
    }
    await this.createAndSendOtp({ userId: user.id, email: user.email });
  }
}
