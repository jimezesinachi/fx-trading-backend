import { IsEmail, IsString, Length } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class VerifyOtpDto {
  @IsEmail()
  @ApiProperty({ example: "user@example.com" })
  email!: string;

  @IsString()
  @Length(6, 6)
  @ApiProperty({ example: "123456" })
  otp!: string;
}
