export type RphLanguage = 'EN' | 'BM';

export type RphStatus = 'draft' | 'ready' | 'completed';

export interface RphActivityStage {
  id: string;
  stage: string;
  durationMinutes: number;
  teacherActivity: string;
  studentActivity: string;
  pak21Method: string;
  assessment: string;
}

export interface PbdMasteryTracker {
  totalStudents: number;
  presentStudents: number;
  achievedCount: number;
  remedialCount: number;
  tp1: number;
  tp2: number;
  tp3: number;
  tp4: number;
  tp5: number;
  tp6: number;
  notes: string;
}

export interface RphDifferentiation {
  remedial: string;
  enrichment: string;
}

export interface WorkspaceSyncMeta {
  docId?: string;
  docUrl?: string;
  sheetUpdatedAt?: string;
  spreadsheetId?: string;
  emailedAt?: string;
}

export interface RphFormInput {
  language: RphLanguage;
  subject: string;
  form: string;
  className: string;
  date: string;
  day: string;
  timeStart: string;
  timeEnd: string;
  week: string;
  theme: string;
  topic: string;
  focusSkills: string;
  contentStandards: string;
  learningStandards: string;
  learningObjectives: string;
  successCriteria: string;
  bbm: string;
  emk: string;
  pak21: string;
  hots: string;
  differentiation: string;
  notes: string;
}

export interface GeneratedRph {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: RphStatus;
  language: RphLanguage;
  subject: string;
  form: string;
  className: string;
  date: string;
  day: string;
  timeStart: string;
  timeEnd: string;
  week: string;
  theme: string;
  topic: string;
  focusSkills: string;
  contentStandards: string;
  learningStandards: string;
  learningObjectives: string[];
  successCriteria: string[];
  activities: RphActivityStage[];
  bbm: string[];
  emk: string[];
  pak21: string[];
  hots: string[];
  differentiation: RphDifferentiation;
  reflection: string;
  pbd: PbdMasteryTracker;
  notes?: string;
  workspaceSync?: WorkspaceSyncMeta;
  isSample?: boolean;
}

export interface SchoolTeacherProfile {
  schoolName: string;
  schoolCode: string;
  district: string;
  teacherName: string;
  teacherRole: string;
  headOfPanelName: string;
  headOfPanelTitle: string;
  principalName: string;
  defaultSubject: string;
  defaultLanguage: RphLanguage;
  defaultForm: string;
}

export interface CurriculumExtract {
  id: string;
  fileName: string;
  mimeType: string;
  createdAt: string;
  summary: string;
  subject: string;
  form: string;
  theme: string;
  topic: string;
  contentStandards: string;
  learningStandards: string;
  keyConcepts: string[];
  rawExcerpt: string;
}

export interface LocalDatabaseState {
  version: number;
  profile: SchoolTeacherProfile;
  rphs: GeneratedRph[];
  weeklyBatchIds: string[];
  weeklyBatchLabel: string;
  extracts: CurriculumExtract[];
  syncCount: number;
}

export interface HealthStatus {
  ok: boolean;
  storageMode: 'local';
  geminiConfigured: boolean;
  geminiModel: string;
  workspaceConfigured: boolean;
  dataDir: string;
  version: string;
}

export interface KpmCorpusItem {
  id: string;
  subject: string;
  form: string;
  language: RphLanguage;
  theme: string;
  topic: string;
  focusSkills: string;
  contentStandards: string;
  learningStandards: string;
  suggestedPak21: string[];
  suggestedEmk: string[];
  summary: string;
}

export interface SmartSearchResult {
  id: string;
  source: 'rph' | 'extract' | 'corpus';
  title: string;
  subtitle: string;
  snippet: string;
  subject: string;
  form: string;
  language: RphLanguage;
  score: number;
  theme?: string;
  topic?: string;
  contentStandards?: string;
  learningStandards?: string;
  focusSkills?: string;
  rphId?: string;
}

export interface ResearchCitation {
  title: string;
  url: string;
}

export interface ResearchResult {
  query: string;
  answer: string;
  citations: ResearchCitation[];
  grounded: boolean;
  model: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export type AppView =
  | 'dashboard'
  | 'generate'
  | 'editor'
  | 'batch'
  | 'search'
  | 'research';
