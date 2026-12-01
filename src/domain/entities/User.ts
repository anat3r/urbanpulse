export interface User {
  id: string;
  username: string;
  passwordHash: string;
}

export type PublicUser = Pick<User, 'id' | 'username'>;
