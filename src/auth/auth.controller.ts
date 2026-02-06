import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";
import { RegisterResponseDto } from "./dto/responses/register-response.dto";
import { VerifyResponseDto } from "./dto/responses/verify-response.dto";
import { LoginDto } from "./dto/login.dto";
import { LoginResponseDto } from "./dto/responses/login-response.dto";
import { ResendOtpDto } from "./dto/resend-otp.dto";
import { ResendOtpResponseDto } from "./dto/responses/resend-otp-response.dto";
import { ErrorResponseDto } from "../common/dto/error-response.dto";
import { errorExample } from "../common/errors";

@Controller("auth")
@ApiTags("auth")
@ApiExtraModels(ErrorResponseDto)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @ApiCreatedResponse({ type: RegisterResponseDto })
  @ApiBadRequestResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("EMAIL_ALREADY_REGISTERED"),
    },
  })
  async register(@Body() dto: RegisterDto): Promise<RegisterResponseDto> {
    await this.authService.register({
      email: dto.email,
      password: dto.password,
    });
    return { message: "OTP sent to email!" };
  }

  @Post("verify")
  @HttpCode(200)
  @ApiOkResponse({ type: VerifyResponseDto })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      examples: {
        invalid: { value: errorExample("INVALID_EMAIL_OR_OTP") },
        expired: { value: errorExample("OTP_EXPIRED") },
      },
    },
  })
  async verify(@Body() dto: VerifyOtpDto): Promise<VerifyResponseDto> {
    return this.authService.verifyOtp({ email: dto.email, otp: dto.otp });
  }

  @Post("login")
  @HttpCode(200)
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("INVALID_CREDENTIALS"),
    },
  })
  @ApiForbiddenResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_VERIFIED_OTP_RESENT"),
    },
  })
  async login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login({ email: dto.email, password: dto.password });
  }

  @Post("resend-otp")
  @HttpCode(200)
  @ApiOkResponse({ type: ResendOtpResponseDto })
  @ApiBadRequestResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      examples: {
        alreadyVerified: { value: errorExample("USER_ALREADY_VERIFIED") },
        emailNotRegistered: { value: errorExample("EMAIL_NOT_REGISTERED") },
      },
    },
  })
  async resendOtp(@Body() dto: ResendOtpDto): Promise<ResendOtpResponseDto> {
    await this.authService.resendOtp({ email: dto.email });
    return { message: "OTP resent to email!" };
  }
}
