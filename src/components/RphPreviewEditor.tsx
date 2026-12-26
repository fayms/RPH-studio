import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarPlus,
  Check,
  Cloud,
  CopyPlus,
  Eye,
  FileSpreadsheet,
  FileText,
  Mail,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { GeneratedRph, SchoolTeacherProfile } from '../types/rph.ts';
import {
  calculateTotalDuration,
  deriveDayFromDate,
  generateId,
  generatePbdReflection,
  splitCommaOrLine,
  splitLines,
} from '../lib/rphUtils.ts';
import {
  buildTrackerCsv,
  buildWordDocHtml,
  downloadCsv,
  downloadWordDoc,
} from '../lib/exportUtils.ts';
import { A4PrintSheet } from './A4PrintSheet.tsx';

interface RphPreviewEditorProps {
  rph: GeneratedRph | null;
  profile: SchoolTeacherProfile;
  inBatch: boolean;
  workspaceConnected: boolean;
  onSave: (rph: GeneratedRph) => Promise<void>;
  onDuplicate: (rph: GeneratedRph) => void;
  onToggleBatch: (rphId: string) => void;
  onPrint: (rph: GeneratedRph) => void;
  onOpenProfile: () => void;
  onWorkspaceExportDoc: (rph: GeneratedRph) => void;
  onWorkspaceAppendSheet: (rph: GeneratedRph) => void;
  onWorkspaceGmailDraft: (rph: GeneratedRph) => void;
  onOpenWorkspaceSetup: () => void;
  onGoGenerate: () => void;
}

export function RphPreviewEditor({
  rph,
  profile,
  inBatch,
  workspaceConnected,
  onSave,
  onDuplicate,
  onToggleBatch,
  onPrint,
  onOpenProfile,
  onWorkspaceExportDoc,
  onWorkspaceAppendSheet,
  onWorkspaceGmailDraft,
  onOpenWorkspaceSetup,
  onGoGenerate,
}: RphPreviewEditorProps) {
  const [draft, setDraft] = useState<GeneratedRph | null>(rph);
  const [saving, setSaving] = useState(false);
  const [printPreview, setPrintPreview] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(rph);
    setDirty(false);
    setPrintPreview(false);
  }, [rph?.id]);

  if (!draft) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
        <div className="text-lg font-bold text-slate-900">No RPH selected</div>
        <p className="text-sm text-slate-500">
          Pick a lesson from your Dashboard or generate a new one to open the editor.
        </p>
        <button
          type="button"
          onClick={onGoGenerate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          <Plus className="w-4 h-4" />
          Generate RPH
        </button>
      </div>
    );
  }

  const update = <K extends keyof GeneratedRph>(key: K, value: GeneratedRph[K]) => {
    setDirty(true);
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      if (key === 'date' || key === 'language') {
        next.day = deriveDayFromDate(next.date, next.language);
      }
      return next;
    });
  };

  const updateActivity = (idx: number, patch: Partial<GeneratedRph['activities'][number]>) => {
    setDirty(true);
    setDraft((prev) => {
      if (!prev) return prev;
      const nextActivities = prev.activities.map((a, i) => (i === idx ? { ...a, ...patch } : a));
      return { ...prev, activities: nextActivities };
    });
  };

  const addActivity = () => {
    setDirty(true);
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            activities: [
              ...prev.activities,
              {
                id: generateId('stg'),
                stage: prev.language === 'BM' ? 'Aktiviti Tambahan' : 'Additional Activity',
                durationMinutes: 10,
                teacherActivity: '',
                studentActivity: '',
                pak21Method: '',
                assessment: '',
              },
            ],
          }
        : prev
    );
  };

  const removeActivity = (idx: number) => {
    setDirty(true);
    setDraft((prev) =>
      prev ? { ...prev, activities: prev.activities.filter((_, i) => i !== idx) } : prev
    );
  };

  const updatePbd = (key: keyof GeneratedRph['pbd'], value: number | string) => {
    setDirty(true);
    setDraft((prev) => {
      if (!prev) return prev;
      const nextPbd = { ...prev.pbd, [key]: value };
      if (key === 'achievedCount' || key === 'presentStudents') {
        const present = Math.max(0, Number(nextPbd.presentStudents) || 0);
        const achieved = Math.max(0, Math.min(present, Number(nextPbd.achievedCount) || 0));
        nextPbd.achievedCount = achieved;
        nextPbd.remedialCount = Math.max(0, present - achieved);
      }
      return { ...prev, pbd: nextPbd };
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await onSave(draft);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleWordExport = () => {
    const html = buildWordDocHtml([draft], profile, `RPH W${draft.week} - ${draft.className}`);
    downloadWordDoc(`rph-w${draft.week}-${draft.className}-${draft.date}`, html);
  };

  const handleCsvExport = () => {
    downloadCsv(`rph-${draft.date}-${draft.className}`, buildTrackerCsv([draft]));
  };

  const totalMins = calculateTotalDuration(draft.activities);
  const masteryPct =
    draft.pbd.presentStudents > 0
      ? Math.round((draft.pbd.achievedCount / draft.pbd.presentStudents) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Sticky Action Bar */}
      <div className="sticky top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 py-3 bg-slate-50/95 backdrop-blur border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? <Save className="w-3.5 h-3.5 animate-pulse" /> : dirty ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
            {saving ? 'Saving...' : dirty ? 'Save Changes' : 'Saved'}
          </button>
          <select
            value={draft.status}
            onChange={(e) => update('status', e.target.value as GeneratedRph['status'])}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            <option value="draft">Draft</option>
            <option value="ready">Ready</option>
            <option value="completed">Completed</option>
          </select>
          <button
            type="button"
            onClick={() => onToggleBatch(draft.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
              inBatch
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            {inBatch ? 'In Weekly Batch' : 'Add to Batch'}
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(draft)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            Adapt
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPrintPreview((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold ${
              printPreview
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {printPreview ? 'Edit View' : 'A4 Preview'}
          </button>
          <button
            type="button"
            onClick={() => onPrint(draft)}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF
          </button>
          <button
            type="button"
            onClick={handleWordExport}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileText className="w-3.5 h-3.5 text-sky-700" />
            .doc
          </button>
          <button
            type="button"
            onClick={handleCsvExport}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            CSV
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Edit School Header & Signature Block"
          >
            <Building2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Optional Google Workspace Export Strip */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <Cloud className={`w-4 h-4 ${workspaceConnected ? 'text-sky-600' : 'text-slate-400'}`} />
          <span>
            {workspaceConnected
              ? 'Google Workspace connected — export directly with confirmation.'
              : 'Optional Google Docs / Sheets / Gmail sync is off (Local-First exports above always work).'}
          </span>
        </div>
        {workspaceConnected ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onWorkspaceExportDoc(draft)}
              className="px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 font-semibold hover:bg-sky-100"
            >
              Google Doc
            </button>
            <button
              type="button"
              onClick={() => onWorkspaceAppendSheet(draft)}
              className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold hover:bg-emerald-100"
            >
              Google Sheet
            </button>
            <button
              type="button"
              onClick={() => onWorkspaceGmailDraft(draft)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100"
            >
              <Mail className="w-3 h-3" />
              Gmail Draft
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenWorkspaceSetup}
            className="text-sky-700 font-semibold hover:underline"
          >
            Setup guide
          </button>
        )}
      </div>

      {printPreview ? (
        <A4PrintSheet rphs={[draft]} profile={profile} previewMode />
      ) : (
        <div className="space-y-5">
          {/* Header Metadata */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                KPM Header & Metadata
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Total Stages: <strong className="text-emerald-700">{totalMins} mins</strong>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600">Subject</span>
                <input
                  value={draft.subject}
                  onChange={(e) => update('subject', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Form</span>
                <input
                  value={draft.form}
                  onChange={(e) => update('form', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Class</span>
                <input
                  value={draft.className}
                  onChange={(e) => update('className', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Language</span>
                <select
                  value={draft.language}
                  onChange={(e) => update('language', e.target.value === 'BM' ? 'BM' : 'EN')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
                >
                  <option value="EN">English (EN)</option>
                  <option value="BM">Bahasa Melayu (BM)</option>
                </select>
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Week</span>
                <input
                  value={draft.week}
                  onChange={(e) => update('week', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Date</span>
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) => update('date', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Time Start</span>
                <input
                  type="time"
                  value={draft.timeStart}
                  onChange={(e) => update('timeStart', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Time End</span>
                <input
                  type="time"
                  value={draft.timeEnd}
                  onChange={(e) => update('timeEnd', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600">Theme / Tema</span>
                <input
                  value={draft.theme}
                  onChange={(e) => update('theme', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Topic / Tajuk</span>
                <input
                  value={draft.topic}
                  onChange={(e) => update('topic', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-semibold"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Focus Skills</span>
                <input
                  value={draft.focusSkills}
                  onChange={(e) => update('focusSkills', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </label>
            </div>
          </div>

          {/* Standards & Objectives */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="block">
              <span className="font-semibold text-slate-700">Content Standards (SK)</span>
              <textarea
                rows={3}
                value={draft.contentStandards}
                onChange={(e) => update('contentStandards', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 leading-relaxed"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Learning Standards (SP)</span>
              <textarea
                rows={3}
                value={draft.learningStandards}
                onChange={(e) => update('learningStandards', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 leading-relaxed"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Learning Objectives (1 per line)</span>
              <textarea
                rows={3}
                value={draft.learningObjectives.join('\n')}
                onChange={(e) => update('learningObjectives', splitLines(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 leading-relaxed"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Success Criteria (1 per line)</span>
              <textarea
                rows={3}
                value={draft.successCriteria.join('\n')}
                onChange={(e) => update('successCriteria', splitLines(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 leading-relaxed"
              />
            </label>
          </div>

          {/* Timed Activities Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                Lesson Stages & Activities ({totalMins} mins)
              </h2>
              <button
                type="button"
                onClick={addActivity}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Stage
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="p-3 text-left w-[18%]">Stage / Mins</th>
                    <th className="p-3 text-left w-[30%]">Teacher Activity</th>
                    <th className="p-3 text-left w-[30%]">Student Activity</th>
                    <th className="p-3 text-left w-[18%]">PAK-21 / Assessment</th>
                    <th className="p-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {draft.activities.map((stg, idx) => (
                    <tr key={stg.id} className="align-top">
                      <td className="p-2.5 space-y-1.5">
                        <input
                          value={stg.stage}
                          onChange={(e) => updateActivity(idx, { stage: e.target.value })}
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 font-semibold"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={180}
                            value={stg.durationMinutes}
                            onChange={(e) =>
                              updateActivity(idx, { durationMinutes: Number(e.target.value) || 5 })
                            }
                            className="w-16 rounded-md border border-slate-300 px-2 py-1 font-mono"
                          />
                          <span className="text-slate-500">min</span>
                        </div>
                      </td>
                      <td className="p-2.5">
                        <textarea
                          rows={4}
                          value={stg.teacherActivity}
                          onChange={(e) => updateActivity(idx, { teacherActivity: e.target.value })}
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 leading-relaxed"
                        />
                      </td>
                      <td className="p-2.5">
                        <textarea
                          rows={4}
                          value={stg.studentActivity}
                          onChange={(e) => updateActivity(idx, { studentActivity: e.target.value })}
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 leading-relaxed"
                        />
                      </td>
                      <td className="p-2.5 space-y-1.5">
                        <input
                          value={stg.pak21Method}
                          onChange={(e) => updateActivity(idx, { pak21Method: e.target.value })}
                          placeholder="PAK-21 method"
                          className="w-full rounded-md border border-slate-300 px-2 py-1"
                        />
                        <input
                          value={stg.assessment}
                          onChange={(e) => updateActivity(idx, { assessment: e.target.value })}
                          placeholder="Assessment"
                          className="w-full rounded-md border border-slate-300 px-2 py-1"
                        />
                      </td>
                      <td className="p-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => removeActivity(idx)}
                          disabled={draft.activities.length <= 1}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pedagogy & Differentiation */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <label className="block">
              <span className="font-semibold text-slate-700">BBM / ABM (comma-separated)</span>
              <textarea
                rows={2}
                value={draft.bbm.join(', ')}
                onChange={(e) => update('bbm', splitCommaOrLine(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">EMK</span>
              <textarea
                rows={2}
                value={draft.emk.join(', ')}
                onChange={(e) => update('emk', splitCommaOrLine(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">PAK-21</span>
              <textarea
                rows={2}
                value={draft.pak21.join(', ')}
                onChange={(e) => update('pak21', splitCommaOrLine(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">KBAT / HOTS</span>
              <textarea
                rows={2}
                value={draft.hots.join(', ')}
                onChange={(e) => update('hots', splitCommaOrLine(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
            <label className="md:col-span-2 block">
              <span className="font-semibold text-slate-700">Differentiation — Remedial / Pemulihan</span>
              <textarea
                rows={2}
                value={draft.differentiation.remedial}
                onChange={(e) =>
                  update('differentiation', { ...draft.differentiation, remedial: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
            <label className="md:col-span-2 block">
              <span className="font-semibold text-slate-700">Differentiation — Enrichment / Pengayaan</span>
              <textarea
                rows={2}
                value={draft.differentiation.enrichment}
                onChange={(e) =>
                  update('differentiation', { ...draft.differentiation, enrichment: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
          </div>

          {/* PBD Mastery & Reflection Tracker */}
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-emerald-900">
                  PBD Mastery & Post-Lesson Reflection
                </h2>
                <p className="text-xs text-slate-500">
                  Track attendance and TP1–TP6 mastery, then auto-fill formal KPM reflection in EN or BM.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => update('reflection', generatePbdReflection(draft.pbd, 'EN'))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Fill EN
                </button>
                <button
                  type="button"
                  onClick={() => update('reflection', generatePbdReflection(draft.pbd, 'BM'))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Fill BM
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-600">Total Pupils</span>
                <input
                  type="number"
                  min={0}
                  value={draft.pbd.totalStudents}
                  onChange={(e) => updatePbd('totalStudents', Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-600">Present</span>
                <input
                  type="number"
                  min={0}
                  value={draft.pbd.presentStudents}
                  onChange={(e) => updatePbd('presentStudents', Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-emerald-700">Achieved</span>
                <input
                  type="number"
                  min={0}
                  value={draft.pbd.achievedCount}
                  onChange={(e) => updatePbd('achievedCount', Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-emerald-300 bg-emerald-50/40 px-2.5 py-2 font-mono"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-amber-700">Remedial</span>
                <input
                  type="number"
                  min={0}
                  value={draft.pbd.remedialCount}
                  onChange={(e) => updatePbd('remedialCount', Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border border-amber-300 bg-amber-50/40 px-2.5 py-2 font-mono"
                />
              </label>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-600">Mastery Rate</span>
                <span className="font-bold text-emerald-700">{masteryPct}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, masteryPct)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-xs">
              {(['tp1', 'tp2', 'tp3', 'tp4', 'tp5', 'tp6'] as const).map((tp) => (
                <label key={tp} className="block">
                  <span className="font-mono font-semibold text-slate-600 uppercase">{tp}</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.pbd[tp]}
                    onChange={(e) => updatePbd(tp, Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono text-center"
                  />
                </label>
              ))}
            </div>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700">Extra Reflection Notes</span>
              <input
                value={draft.pbd.notes}
                onChange={(e) => updatePbd('notes', e.target.value)}
                placeholder="Optional classroom observation to include in auto-generated reflection..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700">Final Reflection / Impak</span>
              <textarea
                rows={4}
                value={draft.reflection}
                onChange={(e) => update('reflection', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
