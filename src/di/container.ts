import { TristarClient } from '../infrastructure/api/TristarClient';
import { SqliteIncidentRepository } from '../infrastructure/storage/SqliteIncidentRepository';
import { SqliteTransitCache } from '../infrastructure/storage/SqliteTransitCache';
import { MonitorTransitUseCase } from '../use-cases/MonitorTransitUseCase';
import { PrepareIncidentUseCase } from '../use-cases/PrepareIncidentUseCase';
import { ZtmApiClient } from '../infrastructure/api/ZtmApiClient';
import { BcryptPasswordHasher } from '../infrastructure/auth/BcryptPasswordHasher';
import { CryptoUserIdGenerator } from '../infrastructure/auth/CryptoUserIdGenerator';
import { ExpoLocationService } from '../infrastructure/location/ExpoLocationService';
import { SqliteAuthRepository } from '../infrastructure/storage/SqliteAuthRepository';
import { SqliteStopRepository } from '../infrastructure/storage/SqliteStopRepository';
import { SqliteThemePreferenceStorage } from '../infrastructure/storage/SqliteThemePreferenceStorage';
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

  const incidentRepository = new SqliteIncidentRepository();
  const transitCache = new SqliteTransitCache();
  const liveDepartures = new GetLiveDeparturesUseCase(apiRepository);

  return {
    incidentRepository,
    monitorTransit: new MonitorTransitUseCase(new TristarClient(), transitCache, liveDepartures),
    prepareIncident: new PrepareIncidentUseCase(stopRepository, transitCache, locationService, idGenerator),
    apiRepository,
    stopRepository,
    authRepository,
    locationService,
    themePreferenceStorage: new SqliteThemePreferenceStorage(),
    getLiveDepartures: liveDepartures,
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
