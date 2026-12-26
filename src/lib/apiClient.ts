import type {
  CurriculumExtract,
  GeneratedRph,
  HealthStatus,
  LocalDatabaseState,
  ResearchResult,
  RphFormInput,
  SchoolTeacherProfile,
  SmartSearchResult,
} from '../types/rph.ts';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const message =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export const apiClient = {
  getHealth: () => requestJson<HealthStatus>('/api/health'),

  // Local-first persistence
  getLocalState: () => requestJson<LocalDatabaseState>('/api/local/state'),

  saveRph: (rph: GeneratedRph) =>
    requestJson<GeneratedRph>('/api/local/rphs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rph),
    }),

  updateRph: (id: string, rph: GeneratedRph) =>
    requestJson<GeneratedRph>(`/api/local/rphs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rph),
    }),

  deleteRph: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/local/rphs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateProfile: (profile: SchoolTeacherProfile) =>
    requestJson<SchoolTeacherProfile>('/api/local/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    }),

  saveWeeklyBatch: (weeklyBatchIds: string[], weeklyBatchLabel: string) =>
    requestJson<{ weeklyBatchIds: string[]; weeklyBatchLabel: string }>('/api/local/batch', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weeklyBatchIds, weeklyBatchLabel }),
    }),

  deleteExtract: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/local/extracts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  restoreBackup: (backup: LocalDatabaseState) =>
    requestJson<LocalDatabaseState>('/api/local/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backup),
    }),

  // Gemini AI routes
  generateRph: (input: RphFormInput, extractId?: string) =>
    requestJson<GeneratedRph>('/api/ai/generate-rph', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, extractId }),
    }),

  adaptRph: (params: {
    sourceRph: GeneratedRph;
    targetClassName: string;
    targetForm: string;
    targetDate: string;
    targetTimeStart: string;
    targetTimeEnd: string;
    proficiencyLevel: 'remedial' | 'intermediate' | 'advanced';
    customNotes?: string;
    useAi: boolean;
  }) =>
    requestJson<GeneratedRph>('/api/ai/adapt-rph', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    }),

  extractFile: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return requestJson<CurriculumExtract>('/api/ai/extract-file', {
      method: 'POST',
      body: form,
    });
  },

  fileQa: (params: { question: string; extractId?: string; file?: File }) => {
    if (params.file) {
      const form = new FormData();
      form.append('question', params.question);
      form.append('file', params.file);
      return requestJson<{ answer: string; fileName: string }>('/api/ai/file-qa', {
        method: 'POST',
        body: form,
      });
    }
    return requestJson<{ answer: string; fileName: string }>('/api/ai/file-qa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: params.question, extractId: params.extractId }),
    });
  },

  smartSearch: (params: {
    query: string;
    sourceFilter: 'all' | 'rph' | 'extract' | 'corpus';
    useAi?: boolean;
    image?: File;
  }) => {
    if (params.image) {
      const form = new FormData();
      form.append('query', params.query);
      form.append('sourceFilter', params.sourceFilter);
      form.append('useAi', String(Boolean(params.useAi)));
      form.append('image', params.image);
      return requestJson<{ results: SmartSearchResult[]; aiNote?: string }>('/api/ai/smart-search', {
        method: 'POST',
        body: form,
      });
    }
    return requestJson<{ results: SmartSearchResult[]; aiNote?: string }>('/api/ai/smart-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: params.query,
        sourceFilter: params.sourceFilter,
        useAi: Boolean(params.useAi),
      }),
    });
  },

  research: (query: string, language: 'EN' | 'BM' = 'EN') =>
    requestJson<ResearchResult>('/api/ai/research', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, language }),
    }),

  // Optional Google Workspace routes (Bearer access token kept strictly in JS memory)
  exportToGoogleDoc: (token: string, rph: GeneratedRph, profile: SchoolTeacherProfile, folderId?: string) =>
    requestJson<{ docId: string; docUrl: string }>('/api/workspace/docs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rph, profile, folderId }),
    }),

  appendToGoogleSheet: (token: string, rphs: GeneratedRph[], spreadsheetId?: string) =>
    requestJson<{ spreadsheetId: string; spreadsheetUrl: string; rowsAppended: number }>(
      '/api/workspace/sheets/append',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rphs, spreadsheetId }),
      }
    ),

  createGmailDraft: (
    token: string,
    params: { to: string; subject?: string; rph: GeneratedRph; docUrl?: string; sendNow?: boolean }
  ) =>
    requestJson<{ id: string; mode: 'draft' | 'sent' }>('/api/workspace/gmail/draft', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    }),
};
