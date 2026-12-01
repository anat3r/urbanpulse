import type { Incident } from '../../domain/entities/Incident';
import { createIncidentStore } from '../createIncidentStore';

const report: Incident = {
  id: 'report', authorId: 'local-user', target: { kind: 'stop', id: 1 }, targetLabel: 'Brama',
  type: 'DELAY', description: 'Opóźnienie', createdAt: 1,
};

it('shows a pending report immediately and rolls back only the failed write', async () => {
  let rejectWrite: (reason: Error) => void = () => undefined;
  const slowWrite = new Promise<void>((_resolve, reject) => { rejectWrite = reject; });
  const repository = { save: jest.fn().mockReturnValueOnce(slowWrite).mockResolvedValue(undefined), listForUser: jest.fn() };
  const store = createIncidentStore(repository);
  const first = store.getState().add(report);
  const assertion = expect(first).rejects.toThrow('SQLite');
  expect(store.getState().byUser[report.authorId]).toEqual([report]);
  expect(store.getState().pendingIds).toEqual(['report']);
  const second = { ...report, id: 'second', createdAt: 2 };
  await store.getState().add(second);
  rejectWrite(new Error('SQLite'));
  await assertion;
  expect(store.getState().byUser[report.authorId]).toEqual([second]);
  expect(store.getState().pendingIds).toEqual([]);
});

it('keeps new optimistic rows when the history read returns', async () => {
  const repository = { save: jest.fn().mockResolvedValue(undefined), listForUser: jest.fn().mockResolvedValue([report]) };
  const store = createIncidentStore(repository);
  const load = store.getState().load(report.authorId);
  const newer = { ...report, id: 'newer', createdAt: 2 };
  await Promise.all([load, store.getState().add(newer)]);
  expect(store.getState().byUser[report.authorId]).toEqual([newer, report]);
  expect(store.getState().byUser.other).toBeUndefined();
});
