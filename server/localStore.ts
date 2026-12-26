import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  CurriculumExtract,
  GeneratedRph,
  LocalDatabaseState,
  SchoolTeacherProfile,
} from '../src/types/rph.ts';
import { createSampleRph, normalizeRph } from '../src/lib/rphUtils.ts';

export const DEFAULT_PROFILE: SchoolTeacherProfile = {
  schoolName: 'SMK Seri Harmoni',
  schoolCode: 'BEA0001',
  district: 'PPD Petaling Utama, Selangor',
  teacherName: 'Cikgu / Teacher Name',
  teacherRole: 'Guru Mata Pelajaran (Subject Teacher)',
  headOfPanelName: 'Ketua Panitia',
  headOfPanelTitle: 'Ketua Panitia / GKMP',
  principalName: 'Pengetua',
  defaultSubject: 'Bahasa Inggeris',
  defaultLanguage: 'EN',
  defaultForm: 'Tingkatan 4',
};

export function createSeedState(): LocalDatabaseState {
  const sample = createSampleRph();
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    rphs: [sample],
    weeklyBatchIds: [sample.id],
    weeklyBatchLabel: 'Week 14 — 2026',
    extracts: [],
    syncCount: 0,
  };
}

export class LocalStore {
  private readonly dataDir: string;
  private readonly filePath: string;
  private state: LocalDatabaseState | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(dataDir: string) {
    this.dataDir = path.resolve(dataDir);
    this.filePath = path.join(this.dataDir, 'rph-studio.json');
  }

  getDataDir(): string {
    return this.dataDir;
  }

  getFilePath(): string {
    return this.filePath;
  }

  private async ensureLoaded(): Promise<LocalDatabaseState> {
    if (this.state) return this.state;
    await fs.mkdir(this.dataDir, { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      this.state = this.validateAndMigrate(parsed);
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT') {
        this.state = createSeedState();
        await this.persistAtomic(this.state);
      } else {
        // Back up corrupted file before resetting to avoid silent data loss
        const corruptPath = `${this.filePath}.corrupt-${Date.now()}.bak`;
        try {
          await fs.rename(this.filePath, corruptPath);
        } catch {
          // ignore
        }
        this.state = createSeedState();
        await this.persistAtomic(this.state);
      }
    }
    return this.state;
  }

  private validateAndMigrate(input: Partial<LocalDatabaseState>): LocalDatabaseState {
    if (!input || typeof input !== 'object') {
      throw new Error('Backup payload must be a JSON object.');
    }
    const profile: SchoolTeacherProfile = {
      ...DEFAULT_PROFILE,
      ...(input.profile && typeof input.profile === 'object' ? input.profile : {}),
    };
    const rphs = Array.isArray(input.rphs)
      ? input.rphs
          .filter((item) => Boolean(item && typeof item === 'object'))
          .map((item) => normalizeRph(item))
      : [];
    const rphIdSet = new Set(rphs.map((r) => r.id));
    const weeklyBatchIds = Array.isArray(input.weeklyBatchIds)
      ? input.weeklyBatchIds.filter((id): id is string => typeof id === 'string' && rphIdSet.has(id))
      : [];
    const extracts = Array.isArray(input.extracts)
      ? input.extracts.filter(
          (ex): ex is CurriculumExtract =>
            Boolean(ex && typeof ex === 'object' && typeof ex.id === 'string' && typeof ex.fileName === 'string')
        )
      : [];
    return {
      version: 1,
      profile,
      rphs,
      weeklyBatchIds,
      weeklyBatchLabel: typeof input.weeklyBatchLabel === 'string' ? input.weeklyBatchLabel : 'Current Week',
      extracts,
      syncCount: Math.max(0, Number(input.syncCount) || 0),
    };
  }

  private async persistAtomic(state: LocalDatabaseState): Promise<void> {
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    const serialized = JSON.stringify(state, null, 2);
    await fs.writeFile(tmpPath, serialized, 'utf-8');
    await fs.rename(tmpPath, this.filePath);
  }

  private enqueueWrite<T>(fn: (state: LocalDatabaseState) => T | Promise<T>): Promise<T> {
    const run = async (): Promise<T> => {
      const state = await this.ensureLoaded();
      const result = await fn(state);
      await this.persistAtomic(state);
      return result;
    };
    const next = this.writeQueue.then(run, run);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  async getState(): Promise<LocalDatabaseState> {
    const state = await this.ensureLoaded();
    return structuredClone(state);
  }

  async saveRph(rphInput: Partial<GeneratedRph>): Promise<GeneratedRph> {
    return this.enqueueWrite((state) => {
      const normalized = normalizeRph(rphInput);
      const existingIdx = state.rphs.findIndex((r) => r.id === normalized.id);
      if (existingIdx >= 0) {
        normalized.createdAt = state.rphs[existingIdx].createdAt;
        normalized.updatedAt = new Date().toISOString();
        state.rphs[existingIdx] = normalized;
      } else {
        state.rphs.unshift(normalized);
      }
      return structuredClone(normalized);
    });
  }

  async deleteRph(id: string): Promise<boolean> {
    return this.enqueueWrite((state) => {
      const before = state.rphs.length;
      state.rphs = state.rphs.filter((r) => r.id !== id);
      state.weeklyBatchIds = state.weeklyBatchIds.filter((bid) => bid !== id);
      return state.rphs.length !== before;
    });
  }

  async updateProfile(profileInput: Partial<SchoolTeacherProfile>): Promise<SchoolTeacherProfile> {
    return this.enqueueWrite((state) => {
      state.profile = {
        ...state.profile,
        ...profileInput,
        defaultLanguage: profileInput.defaultLanguage === 'BM' ? 'BM' : profileInput.defaultLanguage === 'EN' ? 'EN' : state.profile.defaultLanguage,
      };
      return structuredClone(state.profile);
    });
  }

  async setWeeklyBatch(ids: string[], label?: string): Promise<{ weeklyBatchIds: string[]; weeklyBatchLabel: string }> {
    return this.enqueueWrite((state) => {
      const validIds = new Set(state.rphs.map((r) => r.id));
      const deduped: string[] = [];
      for (const id of ids) {
        if (typeof id === 'string' && validIds.has(id) && !deduped.includes(id)) {
          deduped.push(id);
        }
      }
      state.weeklyBatchIds = deduped;
      if (typeof label === 'string' && label.trim()) {
        state.weeklyBatchLabel = label.trim().slice(0, 120);
      }
      return {
        weeklyBatchIds: [...state.weeklyBatchIds],
        weeklyBatchLabel: state.weeklyBatchLabel,
      };
    });
  }

  async addExtract(extract: CurriculumExtract): Promise<CurriculumExtract> {
    return this.enqueueWrite((state) => {
      state.extracts.unshift(extract);
      // Keep most recent 40 extracts so local JSON remains fast
      if (state.extracts.length > 40) {
        state.extracts = state.extracts.slice(0, 40);
      }
      return structuredClone(extract);
    });
  }

  async deleteExtract(id: string): Promise<boolean> {
    return this.enqueueWrite((state) => {
      const before = state.extracts.length;
      state.extracts = state.extracts.filter((ex) => ex.id !== id);
      return state.extracts.length !== before;
    });
  }

  async incrementSyncCount(by = 1): Promise<number> {
    return this.enqueueWrite((state) => {
      state.syncCount += Math.max(0, Number(by) || 0);
      return state.syncCount;
    });
  }

  async replaceState(backup: Partial<LocalDatabaseState>): Promise<LocalDatabaseState> {
    return this.enqueueWrite((state) => {
      const migrated = this.validateAndMigrate(backup);
      state.version = migrated.version;
      state.profile = migrated.profile;
      state.rphs = migrated.rphs;
      state.weeklyBatchIds = migrated.weeklyBatchIds;
      state.weeklyBatchLabel = migrated.weeklyBatchLabel;
      state.extracts = migrated.extracts;
      state.syncCount = migrated.syncCount;
      return structuredClone(state);
    });
  }
}
