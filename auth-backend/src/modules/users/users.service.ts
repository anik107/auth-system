import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: this.normalizeEmail(email) },
    });
  }

  /**
   * Finds a user including the normally-hidden password hash column. Used by the
   * local strategy to verify credentials.
   */
  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: this.normalizeEmail(email) })
      .getOne();
  }

  async create(dto: CreateUserDto): Promise<User> {
    const user = this.usersRepository.create({
      ...dto,
      email: this.normalizeEmail(dto.email),
    });
    return this.usersRepository.save(user);
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.usersRepository.update(
      { id: userId },
      { isEmailVerified: true },
    );
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update({ id: userId }, { passwordHash });
  }

  /**
   * Returns the existing account for an OAuth identity, linking the provider to a
   * pre-existing local account matched by email, or creating a fresh verified
   * account when none exists.
   */
  async findOrCreateFromOAuth(params: {
    email: string;
    fullName: string;
    provider: AuthProvider;
    providerId: string;
  }): Promise<User> {
    const email = this.normalizeEmail(params.email);
    const existing = await this.findByEmail(email);

    if (existing) {
      // Link the provider to an account that signed up locally first.
      if (existing.provider === AuthProvider.LOCAL && !existing.providerId) {
        existing.provider = params.provider;
        existing.providerId = params.providerId;
        existing.isEmailVerified = true;
        return this.usersRepository.save(existing);
      }
      return existing;
    }

    return this.create({
      email,
      fullName: params.fullName,
      provider: params.provider,
      providerId: params.providerId,
      isEmailVerified: true,
      passwordHash: null,
    });
  }

  async getByIdOrThrow(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
