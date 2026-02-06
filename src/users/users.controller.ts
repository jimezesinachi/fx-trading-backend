import { Controller, Get, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { UserResponseDto } from "./dto/user-response.dto";
import { ErrorResponseDto } from "../common/dto/error-response.dto";
import { requireNotNull, errorExample } from "../common/errors";

@Controller("users")
@UseGuards(JwtAuthGuard)
@ApiTags("users")
@ApiBearerAuth()
@ApiExtraModels(ErrorResponseDto)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("UNAUTHORIZED"),
    },
  })
  @ApiNotFoundResponse({
    schema: {
      allOf: [{ $ref: getSchemaPath(ErrorResponseDto) }],
      example: errorExample("USER_NOT_FOUND"),
    },
  })
  async getMe(@CurrentUser() user: AuthUser): Promise<UserResponseDto> {
    const found = requireNotNull({
      value: await this.usersService.findById(user.userId),
      key: "USER_NOT_FOUND",
    });
    return {
      id: found.id,
      email: found.email,
      isVerified: found.isVerified,
      createdAt: found.createdAt,
    };
  }
}
