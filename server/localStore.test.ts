import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { LocalStore } from './localStore.ts';
import { createBlankRph } from '../src/lib/rphUtils.ts';

async function withTempStore(fn: (store: LocalStore, dir: string) => Promise<void>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rph-studio-test-'));
  try {
    const store = new LocalStore(dir);
    await fn(store, dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('LocalStore seeds initial profile and sample RPH on first boot', async () => {
  await withTempStore(async (store, dir) => {
    const state = await store.getState();
    assert.equal(state.rphs.length, 1);
    assert.equal(state.weeklyBatchIds.length, 1);
    assert.ok(state.profile.schoolName.length > 0);
    const stat = await fs.stat(path.join(dir, 'rph-studio.json'));
    assert.ok(stat.size > 0);
  });
});

test('LocalStore handles save, update, delete, and weekly batch pruning', async () => {
  await withTempStore(async (store) => {
    const draft = createBlankRph({ topic: 'Linear Equations', className: '3 Cekal' });
    const saved = await store.saveRph(draft);
    await store.setWeeklyBatch([saved.id], 'Week 20');

    let state = await store.getState();
    assert.equal(state.rphs.length, 2);
    assert.deepEqual(state.weeklyBatchIds, [saved.id]);
    assert.equal(state.weeklyBatchLabel, 'Week 20');

    await store.saveRph({ ...saved, topic: 'Linear Equations (Updated)' });
    state = await store.getState();
    assert.equal(state.rphs.find((r) => r.id === saved.id)?.topic, 'Linear Equations (Updated)');

    const removed = await store.deleteRph(saved.id);
    assert.equal(removed, true);
    state = await store.getState();
    assert.equal(state.rphs.length, 1);
    assert.deepEqual(state.weeklyBatchIds, []);
  });
});

test('LocalStore updates profile and supports backup/restore round-trip', async () => {
  await withTempStore(async (store) => {
    await store.updateProfile({ schoolName: 'SMK Merdeka', teacherName: 'Puan Sara' });
    const backup = await store.getState();

    const extra = createBlankRph({ topic: 'Temp Lesson' });
    await store.saveRph(extra);
    assert.equal((await store.getState()).rphs.length, 2);

    const restored = await store.replaceState(backup);
    assert.equal(restored.rphs.length, 1);
    assert.equal(restored.profile.schoolName, 'SMK Merdeka');
    assert.equal(restored.profile.teacherName, 'Puan Sara');
  });
});
