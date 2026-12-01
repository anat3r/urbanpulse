import * as Crypto from 'expo-crypto';

import type { IUserIdGenerator } from '../../domain/repositories/IUserIdGenerator';

export class CryptoUserIdGenerator implements IUserIdGenerator {
  public createId(): string {
    return Crypto.randomUUID();
  }
}
