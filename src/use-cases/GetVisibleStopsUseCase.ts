import type { Stop } from '../domain/entities/Stop';
import type { IStopRepository } from '../domain/repositories/IStopRepository';
import { GeoBoundingBox } from '../domain/value-objects/GeoBoundingBox';

export class GetVisibleStopsUseCase {
  constructor(private readonly repository: IStopRepository) {}

  async execute(box: GeoBoundingBox): Promise<Stop[]> {
    if (!box.shouldRenderMarkers()) return [];
    await this.repository.initDatabase();
    return this.repository.getStopsInBoundingBox(box);
  }
}
