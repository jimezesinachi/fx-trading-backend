import { ApiProperty } from "@nestjs/swagger";

export class RegisterResponseDto {
  @ApiProperty({ example: "OTP sent to email!" })
  message!: string;
}
