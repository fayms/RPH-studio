import { useRef, useState } from 'react';
import {
  Building2,
  CalendarPlus,
  CopyPlus,
  Download,
  FileSpreadsheet,
  FolderOpen,
  HardDrive,
  KeyRound,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  GeneratedRph,
  HealthStatus,
  LocalDatabaseState,
  SchoolTeacherProfile,
} from '../types/rph.ts';
import { buildTrackerCsv, downloadCsv, downloadJsonBackup } from '../lib/exportUtils.ts';

interface DashboardHomeProps {
  state: LocalDatabaseState;
  health: HealthStatus | null;
  onNewRph: () => void;
  onEditRph: (rph: GeneratedRph) => void;
  onDuplicateRph: (rph: GeneratedRph) => void;
  onDeleteRph: (rph: GeneratedRph) => void;
  onToggleBatch: (rphId: string) => void;
  onPrintRph: (rph: GeneratedRph) => void;
  onOpenBatch: () => void;
  onOpenProfile: () => void;
  onRestoreBackup: (data: LocalDatabaseState) => Promise<void>;
}

export function DashboardHome({
  state,
  health,
  onNewRph,
  onEditRph,
  onDuplicateRph,
  onDeleteRph,
  onToggleBatch,
  onPrintRph,
  onOpenBatch,
  onOpenProfile,
  onRestoreBackup,
}: DashboardHomeProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'ready' | 'completed'>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const profile: SchoolTeacherProfile = state.profile;
  const batchSet = new Set(state.weeklyBatchIds);

  const filtered = state.rphs.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return [r.topic, r.subject, r.form, r.className, r.date, r.theme, r.learningStandards]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const handleExportCsv = () => {
    const csv = buildTrackerCsv(state.rphs);
    downloadCsv(`rph-tracker-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as LocalDatabaseState;
      await onRestoreBackup(parsed);
    } catch {
      alert('Selected file is not a valid RPH Studio JSON backup.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {profile.schoolName} • {profile.teacherName} — Local-first KPM RPH Library
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <Building2 className="w-4 h-4 text-slate-500" />
            School Header
          </button>
          <button
            type="button"
            onClick={onNewRph}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New RPH
          </button>
        </div>
      </div>

      {/* Gemini API Key Setup Notice */}
      {health && !health.geminiConfigured && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 flex flex-col sm:flex-row sm:items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="text-sm text-amber-950 flex-1 space-y-1">
            <div className="font-bold">AI generation is optional — add a free Gemini API key when ready</div>
            <p className="text-xs text-amber-900/90 leading-relaxed">
              You can create, edit, duplicate, batch, print A4 PDF, and export Word/CSV files right now with zero setup.
              To unlock AI RPH generation, file extraction, and web-grounded curriculum briefs: copy{' '}
              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env.example</code> to{' '}
              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env</code>, paste a free key into{' '}
              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">GEMINI_API_KEY</code>, and restart the server.
            </p>
          </div>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 self-start"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Get Free Key
          </a>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Saved RPHs
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-slate-900">
              {state.rphs.length}
            </span>
            <span className="text-xs text-slate-500">
              {state.rphs.filter((r) => r.status === 'completed').length} completed
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Stored locally in <span className="font-mono text-slate-700">data/rph-studio.json</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenBatch}
          className="text-left rounded-2xl border border-slate-200 bg-white p-5 hover:border-emerald-300 hover:shadow-sm transition"
        >
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Weekly Batch Pack
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-emerald-700">
              {state.weeklyBatchIds.length}
            </span>
            <span className="text-xs text-slate-500">lessons queued</span>
          </div>
          <div className="mt-3 text-xs font-medium text-emerald-700 flex items-center gap-1">
            <FolderOpen className="w-3.5 h-3.5" />
            {state.weeklyBatchLabel} → Open Batch
          </div>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Storage & Backups
          </div>
          <div className="mt-2 flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-600" />
            <span className="text-sm font-bold text-slate-900">Local-First Mode</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadJsonBackup(state)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">RPH History Library</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topic, class, subject..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none w-56"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'draft' | 'ready' | 'completed')
              }
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="ready">Ready</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No RPHs match your filter. Click <strong>New RPH</strong> to create your first lesson plan.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Date / Time</th>
                  <th className="px-4 py-3">Form & Class</th>
                  <th className="px-4 py-3">Subject & Topic</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const inBatch = batchSet.has(r.id);
                  const statusStyles = {
                    draft: 'bg-slate-100 text-slate-700',
                    ready: 'bg-sky-100 text-sky-800',
                    completed: 'bg-emerald-100 text-emerald-800',
                  };
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono font-medium text-slate-900">{r.date}</div>
                        <div className="text-slate-500">
                          {r.day} • {r.timeStart}–{r.timeEnd}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{r.className}</div>
                        <div className="text-slate-500">
                          {r.form} • W{r.week}
                        </div>
                      </td>
                      <td className="px-4 py-3 min-w-[240px]">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900">{r.topic}</span>
                          {r.isSample && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-800">
                              Sample
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {r.subject} • {r.language}
                          {r.pbd.presentStudents > 0 && r.pbd.achievedCount > 0 && (
                            <span className="ml-2 text-emerald-700 font-mono">
                              PBD {Math.round((r.pbd.achievedCount / r.pbd.presentStudents) * 100)}%
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${statusStyles[r.status]}`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditRph(r)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateRph(r)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                            title="Duplicate & Adapt for another class"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBatch(r.id)}
                            className={`p-1.5 rounded-lg border transition ${
                              inBatch
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                            }`}
                            title={inBatch ? 'Remove from Weekly Batch' : 'Add to Weekly Batch'}
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintRph(r)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            title="Print A4 PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRph(r)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                            title="Delete RPH"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
