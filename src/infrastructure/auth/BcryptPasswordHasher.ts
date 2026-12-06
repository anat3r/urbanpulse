import * as bcrypt from 'bcryptjs';
import * as Crypto from 'expo-crypto';

import type { IPasswordHasher } from '../../domain/repositories/IPasswordHasher';

export class BcryptPasswordHasher implements IPasswordHasher {
  constructor() {
    bcrypt.setRandomFallback((length) =>
      Array.from(Crypto.getRandomValues(new Uint8Array(length)))
    );
  }

  public hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, 10);
  }

  public verify(plainText: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plainText, hash);
  }
}
