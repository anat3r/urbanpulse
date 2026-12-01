import type { PublicUser } from '../domain/entities/User';
import type { IAuthRepository } from '../domain/repositories/IAuthRepository';
import type { IPasswordHasher } from '../domain/repositories/IPasswordHasher';

export class LoginUserUseCase {
  constructor(
    private readonly authRepository: IAuthRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  public async execute(username: string, password: string): Promise<PublicUser> {
    const user = await this.authRepository.findByUsername(username.trim());
    if (!user || !(await this.passwordHasher.verify(password, user.passwordHash))) {
      throw new Error('Nieprawidłowa nazwa użytkownika lub hasło.');
    }
    return { id: user.id, username: user.username };
  }
}
