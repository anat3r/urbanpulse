import type { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import type { IPasswordHasher } from '../../domain/repositories/IPasswordHasher';
import type { IUserIdGenerator } from '../../domain/repositories/IUserIdGenerator';
import { UsernameAlreadyExistsError } from '../../domain/errors/UsernameAlreadyExistsError';
import { RegisterUserUseCase } from '../RegisterUserUseCase';

describe('RegisterUserUseCase', () => {
  let repository: jest.Mocked<IAuthRepository>;
  let hasher: jest.Mocked<IPasswordHasher>;
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    repository = { findByUsername: jest.fn().mockResolvedValue(null), createUser: jest.fn() };
    hasher = { hash: jest.fn().mockResolvedValue('hashed'), verify: jest.fn() };
    const ids: IUserIdGenerator = { createId: () => 'user-1' };
    useCase = new RegisterUserUseCase(repository, hasher, ids);
  });

  it('trims the name, stores only the hash and returns no password data', async () => {
    await expect(useCase.execute('  anna  ', '1234')).resolves.toEqual({ id: 'user-1', username: 'anna' });
    expect(repository.createUser).toHaveBeenCalledWith({ id: 'user-1', username: 'anna', passwordHash: 'hashed' });
  });

  it('rejects an empty name and a password shorter than four characters', async () => {
    await expect(useCase.execute('   ', '1234')).rejects.toThrow('Nazwa użytkownika jest wymagana.');
    await expect(useCase.execute('anna', '123')).rejects.toThrow('co najmniej 4 znaki');
    expect(repository.createUser).not.toHaveBeenCalled();
  });

  it('rejects a name that is already taken', async () => {
    repository.findByUsername.mockResolvedValue({ id: 'x', username: 'anna', passwordHash: 'h' });
    await expect(useCase.execute('anna', '1234')).rejects.toBeInstanceOf(UsernameAlreadyExistsError);
    expect(hasher.hash).not.toHaveBeenCalled();
  });
});
