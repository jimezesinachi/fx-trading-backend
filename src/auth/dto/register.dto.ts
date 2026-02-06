import { IsEmail, IsString, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RegisterDto {
  @IsEmail()
  @ApiProperty({ example: "user@example.com" })
  email!: string;

  @IsString()
  @MinLength(8)
  @ApiProperty({ example: "strong-password" })
  password!: string;
}
