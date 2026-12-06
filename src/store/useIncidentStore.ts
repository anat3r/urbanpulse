import { getContainer } from '../di/container';
import { createIncidentStore } from './createIncidentStore';

export const useIncidentStore = createIncidentStore(getContainer().incidentRepository);
