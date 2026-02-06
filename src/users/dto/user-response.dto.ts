import { ApiProperty } from "@nestjs/swagger";

export class UserResponseDto {
  @ApiProperty({ example: "b6f44f11-cd45-400e-a3d5-0b13e3111a61" })
  id!: string;

  @ApiProperty({ example: "user@example.com" })
  email!: string;

  @ApiProperty({ example: true })
  isVerified!: boolean;

  @ApiProperty({ example: "2026-02-05T12:00:00.000Z" })
  createdAt!: Date;
}
