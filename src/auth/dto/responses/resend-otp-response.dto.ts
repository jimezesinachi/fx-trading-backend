import { ApiProperty } from "@nestjs/swagger";

export class ResendOtpResponseDto {
  @ApiProperty({ example: "OTP resent to email!" })
  message!: string;
}
