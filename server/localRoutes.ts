import { Router } from 'express';
import type { LocalStore } from './localStore.ts';
import type { GeneratedRph, LocalDatabaseState, SchoolTeacherProfile } from '../src/types/rph.ts';

export function createLocalRouter(store: LocalStore): Router {
  const router = Router();

  router.get('/state', async (_req, res) => {
    try {
      const state = await store.getState();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to read local store.' });
    }
  });

  router.post('/rphs', async (req, res) => {
    try {
      const body = req.body as Partial<GeneratedRph>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid RPH payload.' });
        return;
      }
      const saved = await store.saveRph(body);
      res.status(201).json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to save RPH.' });
    }
  });

  router.put('/rphs/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const body = req.body as Partial<GeneratedRph>;
      if (!id || !body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid RPH ID or payload.' });
        return;
      }
      const saved = await store.saveRph({ ...body, id });
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to update RPH.' });
    }
  });

  router.delete('/rphs/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const removed = await store.deleteRph(id);
      if (!removed) {
        res.status(404).json({ error: 'RPH not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to delete RPH.' });
    }
  });

  router.put('/profile', async (req, res) => {
    try {
      const body = req.body as Partial<SchoolTeacherProfile>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid profile payload.' });
        return;
      }
      const saved = await store.updateProfile(body);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to save profile.' });
    }
  });

  router.put('/batch', async (req, res) => {
    try {
      const { weeklyBatchIds, weeklyBatchLabel } = req.body as {
        weeklyBatchIds?: string[];
        weeklyBatchLabel?: string;
      };
      if (!Array.isArray(weeklyBatchIds)) {
        res.status(400).json({ error: 'weeklyBatchIds must be an array.' });
        return;
      }
      const saved = await store.setWeeklyBatch(weeklyBatchIds, weeklyBatchLabel);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to save weekly batch.' });
    }
  });

  router.delete('/extracts/:id', async (req, res) => {
    try {
      const removed = await store.deleteExtract(String(req.params.id || '').trim());
      if (!removed) {
        res.status(404).json({ error: 'Extract not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to delete extract.' });
    }
  });

  router.get('/backup', async (_req, res) => {
    try {
      const state = await store.getState();
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="rph-studio-backup-${dateStr}.json"`);
      res.send(JSON.stringify(state, null, 2));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to export backup.' });
    }
  });

  router.post('/restore', async (req, res) => {
    try {
      const body = req.body as Partial<LocalDatabaseState>;
      if (!body || typeof body !== 'object' || !Array.isArray(body.rphs)) {
        res.status(400).json({ error: 'Backup JSON must include an rphs array.' });
        return;
      }
      const restored = await store.replaceState(body);
      res.json(restored);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Failed to restore backup.' });
    }
  });

  return router;
}
