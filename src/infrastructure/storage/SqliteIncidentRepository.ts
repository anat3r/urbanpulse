import type { Incident, IncidentTargetKind, IncidentType } from '../../domain/entities/Incident';
import type { IIncidentRepository } from '../../domain/repositories/IIncidentRepository';
import { getDatabase, queueDatabaseWrite } from './SqliteDatabase';

interface IncidentRow {
  id: string;
  author_id: string;
  target_kind: IncidentTargetKind;
  target_id: number;
  target_label: string;
  type: IncidentType;
  description: string;
  created_at: number;
}

export class SqliteIncidentRepository implements IIncidentRepository {
  async save(incident: Incident): Promise<void> {
    await queueDatabaseWrite(async (db) => {
      await db.runAsync(
        `INSERT INTO incidents (id, author_id, target_kind, target_id, target_label, type, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        incident.id, incident.authorId, incident.target.kind, incident.target.id, incident.targetLabel,
        incident.type, incident.description, incident.createdAt
      );
    });
  }

  async listForUser(authorId: string): Promise<readonly Incident[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<IncidentRow>(
      'SELECT * FROM incidents WHERE author_id = ? ORDER BY created_at DESC, id',
      authorId
    );
    return rows.map((row) => ({
      id: row.id,
      authorId: row.author_id,
      target: { kind: row.target_kind, id: row.target_id },
      targetLabel: row.target_label,
      type: row.type,
      description: row.description,
      createdAt: row.created_at,
    }));
  }
}
