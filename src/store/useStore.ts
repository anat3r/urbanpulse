import { getContainer } from '../di/container';
import { createAppStore } from './createAppStore';

export const useStore = createAppStore(getContainer().stopRepository);
