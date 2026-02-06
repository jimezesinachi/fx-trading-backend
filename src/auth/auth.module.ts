import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { OtpVerificationEntity } from "./otp-verification.entity";
import { UsersModule } from "../users/users.module";
import { JwtStrategy } from "./jwt.strategy";
import { MailerModule } from "../mailer/mailer.module";
import { ConfigService } from "@nestjs/config";
import { AppConfig } from "../config/configuration";

@Module({
  imports: [
    UsersModule,
    MailerModule,
    TypeOrmModule.forFeature([OtpVerificationEntity]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<{ app: AppConfig }>) => {
        const config = configService.get<AppConfig>("app");
        if (!config) {
          throw new Error("Missing config!");
        }

        return {
          secret: config.jwtSecret,
          signOptions: { expiresIn: "7d" },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
