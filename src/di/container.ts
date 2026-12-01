import { ZtmApiClient } from '../infrastructure/api/ZtmApiClient';
import { BcryptPasswordHasher } from '../infrastructure/auth/BcryptPasswordHasher';
import { CryptoUserIdGenerator } from '../infrastructure/auth/CryptoUserIdGenerator';
import { SqliteAuthRepository } from '../infrastructure/storage/SqliteAuthRepository';
import { SqliteStopRepository } from '../infrastructure/storage/SqliteStopRepository';
import { GetLiveDeparturesUseCase } from '../use-cases/GetLiveDeparturesUseCase';
import { LoginUserUseCase } from '../use-cases/LoginUserUseCase';
import { RegisterUserUseCase } from '../use-cases/RegisterUserUseCase';
import { SyncStopsUseCase } from '../use-cases/SyncStopsUseCase';

function createContainer() {
  const apiRepository = new ZtmApiClient();
  const stopRepository = new SqliteStopRepository();
  const authRepository = new SqliteAuthRepository();
  const passwordHasher = new BcryptPasswordHasher();
  const idGenerator = new CryptoUserIdGenerator();

  return {
    apiRepository,
    stopRepository,
    authRepository,
    getLiveDepartures: new GetLiveDeparturesUseCase(apiRepository),
    syncStops: new SyncStopsUseCase(stopRepository, apiRepository),
    registerUser: new RegisterUserUseCase(authRepository, passwordHasher, idGenerator),
    loginUser: new LoginUserUseCase(authRepository, passwordHasher),
  };
}

let container: ReturnType<typeof createContainer> | undefined;

export function getContainer(): ReturnType<typeof createContainer> {
  container ??= createContainer();
  return container;
}
