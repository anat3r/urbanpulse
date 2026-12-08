import type { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import type { IPasswordHasher } from '../../domain/repositories/IPasswordHasher';
import { LoginUserUseCase } from '../LoginUserUseCase';

describe('LoginUserUseCase', () => {
  const user = { id: 'user-1', username: 'anna', passwordHash: 'hashed' };
  let repository: jest.Mocked<IAuthRepository>;
  let hasher: jest.Mocked<IPasswordHasher>;
  let useCase: LoginUserUseCase;

  beforeEach(() => {
    repository = { findByUsername: jest.fn().mockResolvedValue(user), createUser: jest.fn() };
    hasher = { hash: jest.fn(), verify: jest.fn().mockResolvedValue(true) };
    useCase = new LoginUserUseCase(repository, hasher);
  });

  it('returns the user without the password hash', async () => {
    await expect(useCase.execute(' anna ', '1234')).resolves.toEqual({ id: 'user-1', username: 'anna' });
    expect(repository.findByUsername).toHaveBeenCalledWith('anna');
    expect(hasher.verify).toHaveBeenCalledWith('1234', 'hashed');
  });

  it('gives the same message for a wrong password and an unknown user', async () => {
    const message = 'Nieprawidłowa nazwa użytkownika lub hasło.';
    hasher.verify.mockResolvedValue(false);
    await expect(useCase.execute('anna', 'zle')).rejects.toThrow(message);
    repository.findByUsername.mockResolvedValue(null);
    await expect(useCase.execute('nikt', '1234')).rejects.toThrow(message);
  });
});
