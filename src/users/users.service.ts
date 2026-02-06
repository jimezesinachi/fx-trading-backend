import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserEntity } from "./user.entity";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
  ) {}

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.usersRepo.findOne({ where: { email } });
  }

  async findById(userId: string): Promise<UserEntity | null> {
    return this.usersRepo.findOne({ where: { id: userId } });
  }

  async createUser(input: {
    email: string;
    passwordHash: string;
  }): Promise<UserEntity> {
    const user = this.usersRepo.create({
      email: input.email,
      passwordHash: input.passwordHash,
      isVerified: false,
    });
    return this.usersRepo.save(user);
  }

  async markVerified(input: { userId: string }): Promise<void> {
    await this.usersRepo.update({ id: input.userId }, { isVerified: true });
  }
}
