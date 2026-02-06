import { ApiProperty } from "@nestjs/swagger";

export class ErrorResponseDto {
  @ApiProperty({ example: "Bad Request" })
  error!: string;

  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({
    example: "Invalid input",
    oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
  })
  message!: string | string[];
}
