import { ZtmApiClient } from '../infrastructure/api/ZtmApiClient';
import { BcryptPasswordHasher } from '../infrastructure/auth/BcryptPasswordHasher';
import { CryptoUserIdGenerator } from '../infrastructure/auth/CryptoUserIdGenerator';
import { ExpoLocationService } from '../infrastructure/location/ExpoLocationService';
import { SqliteAuthRepository } from '../infrastructure/storage/SqliteAuthRepository';
import { SqliteStopRepository } from '../infrastructure/storage/SqliteStopRepository';
import { GetLiveDeparturesUseCase } from '../use-cases/GetLiveDeparturesUseCase';
import { LoginUserUseCase } from '../use-cases/LoginUserUseCase';
import { RegisterUserUseCase } from '../use-cases/RegisterUserUseCase';
import { SyncStopsUseCase } from '../use-cases/SyncStopsUseCase';
import { GetVisibleStopsUseCase } from '../use-cases/GetVisibleStopsUseCase';

function createContainer() {
  const apiRepository = new ZtmApiClient();
  const stopRepository = new SqliteStopRepository();
  const authRepository = new SqliteAuthRepository();
  const passwordHasher = new BcryptPasswordHasher();
  const idGenerator = new CryptoUserIdGenerator();
  const locationService = new ExpoLocationService();

  return {
    apiRepository,
    stopRepository,
    authRepository,
    locationService,
    getLiveDepartures: new GetLiveDeparturesUseCase(apiRepository),
    syncStops: new SyncStopsUseCase(stopRepository, apiRepository),
    registerUser: new RegisterUserUseCase(authRepository, passwordHasher, idGenerator),
    loginUser: new LoginUserUseCase(authRepository, passwordHasher),
    getVisibleStops: new GetVisibleStopsUseCase(stopRepository),
  };
}

let container: ReturnType<typeof createContainer> | undefined;

export function getContainer(): ReturnType<typeof createContainer> {
  container ??= createContainer();
  return container;
}
