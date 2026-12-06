import type { PublicUser, User } from '../domain/entities/User';
import { UsernameAlreadyExistsError } from '../domain/errors/UsernameAlreadyExistsError';
import type { IAuthRepository } from '../domain/repositories/IAuthRepository';
import type { IPasswordHasher } from '../domain/repositories/IPasswordHasher';
import type { IUserIdGenerator } from '../domain/repositories/IUserIdGenerator';

export class RegisterUserUseCase {
  constructor(
    private readonly authRepository: IAuthRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly idGenerator: IUserIdGenerator
  ) {}

  public async execute(username: string, password: string): Promise<PublicUser> {
    const normalizedUsername = username.trim();
    if (!normalizedUsername) throw new Error('Nazwa użytkownika jest wymagana.');
    if (password.length < 4) {
      throw new Error('Hasło musi mieć co najmniej 4 znaki.');
    }

    if (await this.authRepository.findByUsername(normalizedUsername)) {
      throw new UsernameAlreadyExistsError();
    }

    const user: User = {
      id: this.idGenerator.createId(),
      username: normalizedUsername,
      passwordHash: await this.passwordHasher.hash(password),
    };
    await this.authRepository.createUser(user);
    return { id: user.id, username: user.username };
  }
}
