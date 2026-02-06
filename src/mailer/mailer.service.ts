import { Injectable } from "@nestjs/common";
import * as nodemailer from "nodemailer";
import { ConfigService } from "@nestjs/config";
import { AppConfig } from "../config/configuration";

@Injectable()
export class MailerService {
  private readonly transporter: nodemailer.Transporter;
  private readonly fromEmail: string;

  constructor(
    private readonly configService: ConfigService<{ app: AppConfig }>,
  ) {
    const config = this.configService.get<AppConfig>("app");

    if (!config) {
      throw new Error("Missing mailer configuration!");
    }

    this.fromEmail = config.smtpUser;

    this.transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === 465,
      auth: {
        user: config.smtpUser,
        pass: config.smtpPass,
      },
    });
  }

  async sendOtp(input: { email: string; otp: string }): Promise<void> {
    const config = this.configService.get<AppConfig>("app");

    if (!config) {
      throw new Error("Missing mailer configuration!");
    }

    const timeoutMs = 7000;
    const sendPromise = this.transporter.sendMail({
      from: this.fromEmail,
      to: input.email,
      subject: "Your OTP Verification Code",
      text: `Your OTP is ${input.otp}. It expires in ${config.otpTtlMinutes} minutes.`,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Email send timeout")), timeoutMs);
    });

    try {
      await Promise.race([sendPromise, timeoutPromise]);
    } catch (error) {
      // Fail gracefully: OTP already saved; email delivery can be retried by client.
      // eslint-disable-next-line no-console
      console.warn("Failed to send OTP email", error);
    }
  }
}
