export class UsernameAlreadyExistsError extends Error {
  constructor() {
    super('Nazwa użytkownika jest już zajęta.');
    this.name = 'UsernameAlreadyExistsError';
  }
}
