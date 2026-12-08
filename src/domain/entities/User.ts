export interface User {
  readonly id: string;
  readonly username: string;
  readonly passwordHash: string;
}

export type PublicUser = Pick<User, 'id' | 'username'>;
