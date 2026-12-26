import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import type { GeneratedRph, SchoolTeacherProfile } from '../types/rph.ts';
import {
  buildTrackerCsv,
  buildWordDocHtml,
  downloadCsv,
  downloadWordDoc,
} from '../lib/exportUtils.ts';
import { A4PrintSheet } from './A4PrintSheet.tsx';

interface WeeklyBatchViewProps {
  allRphs: GeneratedRph[];
  batchIds: string[];
  batchLabel: string;
  profile: SchoolTeacherProfile;
  workspaceConnected: boolean;
  onSaveBatch: (ids: string[], label: string) => Promise<void>;
  onEditRph: (rph: GeneratedRph) => void;
  onPrintBatch: (rphs: GeneratedRph[], label: string) => void;
  onSyncBatchToSheet: (rphs: GeneratedRph[]) => void;
}

export function WeeklyBatchView({
  allRphs,
  batchIds,
  batchLabel,
  profile,
  workspaceConnected,
  onSaveBatch,
  onEditRph,
  onPrintBatch,
  onSyncBatchToSheet,
}: WeeklyBatchViewProps) {
  const [label, setLabel] = useState(batchLabel);
  const [previewOpen, setPreviewOpen] = useState(false);

  const rphMap = new Map(allRphs.map((r) => [r.id, r]));
  const batchRphs = batchIds.map((id) => rphMap.get(id)).filter((r): r is GeneratedRph => Boolean(r));
  const availableToAdd = allRphs.filter((r) => !batchIds.includes(r.id));

  const move = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= batchIds.length) return;
    const next = [...batchIds];
    [next[idx], next[target]] = [next[target], next[idx]];
    await onSaveBatch(next, label);
  };

  const remove = async (id: string) => {
    await onSaveBatch(
      batchIds.filter((b) => b !== id),
      label
    );
  };

  const add = async (id: string) => {
    await onSaveBatch([...batchIds, id], label);
  };

  const handleDownloadWord = () => {
    if (batchRphs.length === 0) return;
    const html = buildWordDocHtml(batchRphs, profile, label || 'Weekly RPH Pack');
    downloadWordDoc(label || 'weekly-rph-pack', html);
  };

  const handleDownloadCsv = () => {
    if (batchRphs.length === 0) return;
    downloadCsv(label || 'weekly-rph-tracker', buildTrackerCsv(batchRphs));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Weekly Batch Pack</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Bundle lessons for weekly submission — print a single A4 pack with cover summary or export Word/CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={batchRphs.length === 0}
            onClick={() => setPreviewOpen((v) => !v)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {previewOpen ? 'Hide A4 Preview' : 'Preview Pack'}
          </button>
          <button
            type="button"
            disabled={batchRphs.length === 0}
            onClick={handleDownloadWord}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5 text-sky-700" />
            Weekly .doc
          </button>
          <button
            type="button"
            disabled={batchRphs.length === 0}
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            Weekly CSV
          </button>
          {workspaceConnected && (
            <button
              type="button"
              disabled={batchRphs.length === 0}
              onClick={() => onSyncBatchToSheet(batchRphs)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50"
            >
              <Cloud className="w-3.5 h-3.5" />
              Sync Google Sheet
            </button>
          )}
          <button
            type="button"
            disabled={batchRphs.length === 0}
            onClick={() => onPrintBatch(batchRphs, label)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Print A4 Pack
          </button>
        </div>
      </div>

      {/* Pack Title */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-end gap-3">
        <label className="flex-1 text-xs">
          <span className="font-semibold text-slate-700">Pack Title / Week Label</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Week 14 — 2026"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => onSaveBatch(batchIds, label)}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          Save Label
        </button>
      </div>

      {previewOpen && batchRphs.length > 0 && (
        <A4PrintSheet rphs={batchRphs} profile={profile} packTitle={label} previewMode />
      )}

      {/* Batch Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Queued Lessons ({batchRphs.length})
            </h2>
          </div>
          {batchRphs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No lessons queued yet. Add lessons from the library on the right.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {batchRphs.map((r, idx) => (
                <div key={r.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-800 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onEditRph(r)}
                        className="text-sm font-semibold text-slate-900 hover:text-emerald-700 truncate block text-left"
                      >
                        {r.topic}
                      </button>
                      <div className="text-xs text-slate-500">
                        {r.date} ({r.day}) • {r.timeStart}–{r.timeEnd} • {r.className} • {r.subject}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === batchRphs.length - 1}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(r.id)}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remove from batch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">
              Add from Library ({availableToAdd.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {availableToAdd.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                All saved RPHs are already in this weekly batch.
              </div>
            ) : (
              availableToAdd.map((r) => (
                <div key={r.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{r.topic}</div>
                    <div className="text-[11px] text-slate-500">
                      {r.date} • {r.className}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => add(r.id)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
