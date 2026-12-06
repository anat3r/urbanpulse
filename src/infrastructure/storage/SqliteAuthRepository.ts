import type { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import type { User } from '../../domain/entities/User';
import { UsernameAlreadyExistsError } from '../../domain/errors/UsernameAlreadyExistsError';
import { getDatabase } from './SqliteDatabase';

export class SqliteAuthRepository implements IAuthRepository {
  public async findByUsername(username: string): Promise<User | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<{
      id: string;
      username: string;
      password_hash: string;
    }>('SELECT id, username, password_hash FROM users WHERE username = ?', username);

    return row ? { id: row.id, username: row.username, passwordHash: row.password_hash } : null;
  }

  public async createUser(user: User): Promise<void> {
    const database = await getDatabase();
    try {
      await database.runAsync(
        'INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)',
        user.id,
        user.username,
        user.passwordHash
      );
    } catch (error) {
      if (String(error).includes('UNIQUE constraint failed: users.username')) {
        throw new UsernameAlreadyExistsError();
      }
      throw error;
    }
  }
}
