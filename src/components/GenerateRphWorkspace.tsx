import { useEffect, useState } from 'react';
import {
  Copy,
  FilePlus2,
  FileText,
  Loader2,
  MessageSquare,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CurriculumExtract,
  GeneratedRph,
  HealthStatus,
  RphFormInput,
  SchoolTeacherProfile,
} from '../types/rph.ts';
import { KPM_FORMS, KPM_PRESETS, KPM_SUBJECTS } from '../lib/kpmCorpus.ts';
import { createBlankRph, deriveDayFromDate } from '../lib/rphUtils.ts';
import { apiClient } from '../lib/apiClient.ts';

interface GenerateRphWorkspaceProps {
  profile: SchoolTeacherProfile;
  rphs: GeneratedRph[];
  extracts: CurriculumExtract[];
  health: HealthStatus | null;
  prefill?: Partial<RphFormInput> | null;
  onClearPrefill: () => void;
  onGenerated: (rph: GeneratedRph) => Promise<void>;
  onExtractAdded: (ext: CurriculumExtract) => void;
  onExtractDeleted: (id: string) => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, desc?: string) => void;
}

export function GenerateRphWorkspace({
  profile,
  rphs,
  extracts,
  health,
  prefill,
  onClearPrefill,
  onGenerated,
  onExtractAdded,
  onExtractDeleted,
  onToast,
}: GenerateRphWorkspaceProps) {
  const [tab, setTab] = useState<'manual' | 'upload' | 'saved'>('manual');
  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState<RphFormInput>(() => ({
    language: profile.defaultLanguage || 'EN',
    subject: profile.defaultSubject || 'Bahasa Inggeris',
    form: profile.defaultForm || 'Tingkatan 4',
    className: '4 Amanah',
    date: today,
    day: deriveDayFromDate(today, profile.defaultLanguage || 'EN'),
    timeStart: '08:00',
    timeEnd: '09:00',
    week: '1',
    theme: '',
    topic: '',
    focusSkills: '',
    contentStandards: '',
    learningStandards: '',
    learningObjectives: '',
    successCriteria: '',
    bbm: '',
    emk: '',
    pak21: '',
    hots: '',
    differentiation: '',
    notes: '',
  }));

  const [selectedExtractId, setSelectedExtractId] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  // Upload & Q&A state
  const [uploading, setUploading] = useState(false);
  const [qaExtractId, setQaExtractId] = useState<string>('');
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaBusy, setQaBusy] = useState(false);
  const [qaAnswer, setQaAnswer] = useState<{ fileName: string; answer: string } | null>(null);

  useEffect(() => {
    if (prefill) {
      setForm((prev) => {
        const lang = prefill.language || prev.language;
        const date = prefill.date || prev.date;
        return {
          ...prev,
          ...prefill,
          language: lang,
          date,
          day: deriveDayFromDate(date, lang),
        };
      });
      setTab('manual');
      onClearPrefill();
    }
  }, [prefill, onClearPrefill]);

  const updateField = <K extends keyof RphFormInput>(key: K, value: RphFormInput[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'date' || key === 'language') {
        next.day = deriveDayFromDate(next.date, next.language);
      }
      return next;
    });
  };

  const applyPreset = (data: Partial<RphFormInput>) => {
    setForm((prev) => {
      const lang = data.language || prev.language;
      return {
        ...prev,
        ...data,
        day: deriveDayFromDate(prev.date, lang),
      };
    });
    onToast('info', 'Preset loaded into form');
  };

  const applyExtractToForm = (ext: CurriculumExtract) => {
    setForm((prev) => ({
      ...prev,
      subject: ext.subject || prev.subject,
      form: ext.form || prev.form,
      theme: ext.theme || prev.theme,
      topic: ext.topic || prev.topic,
      contentStandards: ext.contentStandards || prev.contentStandards,
      learningStandards: ext.learningStandards || prev.learningStandards,
      notes: [prev.notes, `Source doc: ${ext.fileName}`].filter(Boolean).join('\n'),
    }));
    setSelectedExtractId(ext.id);
    setTab('manual');
    onToast('success', 'Curriculum extract applied', `Loaded fields from ${ext.fileName}`);
  };

  const handleGenerateAi = async () => {
    if (!form.topic.trim()) {
      onToast('warning', 'Topic required', 'Please enter a lesson topic before generating.');
      return;
    }
    setGenerating(true);
    try {
      const generated = await apiClient.generateRph(form, selectedExtractId || undefined);
      await onGenerated(generated);
      onToast('success', 'RPH generated & saved locally!');
    } catch (err) {
      onToast('error', 'AI generation failed', (err as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = async () => {
    const manual = createBlankRph(form);
    await onGenerated(manual);
    onToast('success', 'Manual RPH draft created');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const extracted = await apiClient.extractFile(file);
      onExtractAdded(extracted);
      setQaExtractId(extracted.id);
      onToast('success', 'Document extracted', file.name);
    } catch (err) {
      onToast('error', 'Extraction failed', (err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleAskQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim() || !qaExtractId) return;
    setQaBusy(true);
    try {
      const resp = await apiClient.fileQa({
        question: qaQuestion.trim(),
        extractId: qaExtractId,
      });
      setQaAnswer(resp);
    } catch (err) {
      onToast('error', 'Document Q&A failed', (err as Error).message);
    } finally {
      setQaBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Generate RPH</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Draft a KPM secondary lesson plan manually, with Gemini AI, or from an uploaded DSKP/textbook file.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: 'manual', label: 'Manual Form' },
            { id: 'upload', label: `Upload File (${extracts.length})` },
            { id: 'saved', label: 'From Saved RPH' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as 'manual' | 'upload' | 'saved')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                tab === item.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'manual' && (
        <div className="space-y-5">
          {/* Presets */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Quick KPM Presets
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {KPM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.data)}
                  className="text-left rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-emerald-400 hover:bg-emerald-50/40 transition"
                >
                  <div className="text-[10px] font-mono font-semibold text-emerald-700">
                    {p.badge}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-1">{p.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 21-field Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
            {selectedExtractId && (
              <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-sky-900">
                <span>
                  Using curriculum context:{' '}
                  <strong>{extracts.find((e) => e.id === selectedExtractId)?.fileName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedExtractId('')}
                  className="text-sky-700 font-semibold hover:underline"
                >
                  Clear
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Language</span>
                <select
                  value={form.language}
                  onChange={(e) => updateField('language', e.target.value === 'BM' ? 'BM' : 'EN')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="EN">English (EN)</option>
                  <option value="BM">Bahasa Melayu (BM)</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Subject</span>
                <select
                  value={form.subject}
                  onChange={(e) => updateField('subject', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  {KPM_SUBJECTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Form (Tingkatan)</span>
                <select
                  value={form.form}
                  onChange={(e) => updateField('form', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  {KPM_FORMS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Class Name</span>
                <input
                  type="text"
                  value={form.className}
                  onChange={(e) => updateField('className', e.target.value)}
                  placeholder="4 Amanah"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Week</span>
                <input
                  type="text"
                  value={form.week}
                  onChange={(e) => updateField('week', e.target.value)}
                  placeholder="14"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Date</span>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Day (Auto)</span>
                <input
                  type="text"
                  value={form.day}
                  onChange={(e) => updateField('day', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">Start</span>
                  <input
                    type="time"
                    value={form.timeStart}
                    onChange={(e) => updateField('timeStart', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">End</span>
                  <input
                    type="time"
                    value={form.timeEnd}
                    onChange={(e) => updateField('timeEnd', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Theme / Tema</span>
                <input
                  type="text"
                  value={form.theme}
                  onChange={(e) => updateField('theme', e.target.value)}
                  placeholder="Science and Technology"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Topic / Tajuk *</span>
                <input
                  type="text"
                  value={form.topic}
                  onChange={(e) => updateField('topic', e.target.value)}
                  placeholder="Smart Devices & Digital Wellbeing"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Focus Skills</span>
                <input
                  type="text"
                  value={form.focusSkills}
                  onChange={(e) => updateField('focusSkills', e.target.value)}
                  placeholder="Writing & Speaking"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Content Standards (SK)</span>
                <textarea
                  rows={2}
                  value={form.contentStandards}
                  onChange={(e) => updateField('contentStandards', e.target.value)}
                  placeholder="e.g. 4.1 Communicate intelligibly through print and digital media..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Learning Standards (SP)</span>
                <textarea
                  rows={2}
                  value={form.learningStandards}
                  onChange={(e) => updateField('learningStandards', e.target.value)}
                  placeholder="e.g. 4.1.3 Explain the main points of an idea or argument"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">SMART Learning Objectives (Optional for AI)</span>
                <textarea
                  rows={2}
                  value={form.learningObjectives}
                  onChange={(e) => updateField('learningObjectives', e.target.value)}
                  placeholder="One objective per line..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Success Criteria (Optional for AI)</span>
                <textarea
                  rows={2}
                  value={form.successCriteria}
                  onChange={(e) => updateField('successCriteria', e.target.value)}
                  placeholder="One criterion per line..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">BBM / Teaching Aids</span>
                <input
                  type="text"
                  value={form.bbm}
                  onChange={(e) => updateField('bbm', e.target.value)}
                  placeholder="Textbook, LCD, Slides"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">EMK (Cross-Curricular)</span>
                <input
                  type="text"
                  value={form.emk}
                  onChange={(e) => updateField('emk', e.target.value)}
                  placeholder="ICT, Values"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">PAK-21 Strategies</span>
                <input
                  type="text"
                  value={form.pak21}
                  onChange={(e) => updateField('pak21', e.target.value)}
                  placeholder="Think-Pair-Share, Gallery Walk"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">KBAT / HOTS</span>
                <input
                  type="text"
                  value={form.hots}
                  onChange={(e) => updateField('hots', e.target.value)}
                  placeholder="Analysing, Evaluating"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Differentiation Strategy</span>
                <textarea
                  rows={2}
                  value={form.differentiation}
                  onChange={(e) => updateField('differentiation', e.target.value)}
                  placeholder="Remedial: ... Enrichment: ..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Extra Teacher Notes</span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Class context, prior knowledge, exam focus..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCreateManual}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FilePlus2 className="w-4 h-4" />
                Create Manual Draft (No AI)
              </button>
              <button
                type="button"
                onClick={handleGenerateAi}
                disabled={generating || !health?.geminiConfigured}
                title={
                  health?.geminiConfigured
                    ? 'Generate complete KPM RPH with Gemini'
                    : 'Set GEMINI_API_KEY in .env to enable AI generation'
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 shadow-sm"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating RPH...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate with Gemini AI
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'upload' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Upload DSKP, RPT, or Textbook File</h2>
            <p className="text-xs text-slate-500">
              Supports PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP, TXT, and CSV up to 20 MB. Requires <code className="font-mono">GEMINI_API_KEY</code>.
            </p>
            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/40 transition">
              {uploading ? (
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
              ) : (
                <Upload className="w-8 h-8 text-slate-400" />
              )}
              <span className="mt-3 text-sm font-semibold text-slate-800">
                {uploading ? 'Extracting curriculum metadata...' : 'Click to upload curriculum file'}
              </span>
              <span className="mt-1 text-xs text-slate-500">Parsed in-memory and saved as structured extract</span>
              <input
                type="file"
                disabled={uploading || !health?.geminiConfigured}
                accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.webp,.txt,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Saved Extracts ({extracts.length})
              </div>
              {extracts.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center border border-slate-100 rounded-xl">
                  No documents extracted yet.
                </div>
              ) : (
                extracts.map((ext) => (
                  <div
                    key={ext.id}
                    className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                      qaExtractId === ext.id
                        ? 'border-emerald-400 bg-emerald-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{ext.fileName}</div>
                          <div className="text-slate-500">
                            {[ext.form, ext.subject, ext.topic].filter(Boolean).join(' • ') || 'Curriculum Document'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onExtractDeleted(ext.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Delete extract"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-slate-600 line-clamp-2">{ext.summary}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => applyExtractToForm(ext)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                      >
                        Apply to Form
                      </button>
                      <button
                        type="button"
                        onClick={() => setQaExtractId(ext.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50"
                      >
                        Ask Q&A
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Document Q&A</h2>
            </div>
            <label className="block text-xs">
              <span className="font-semibold text-slate-700">Target Extract</span>
              <select
                value={qaExtractId}
                onChange={(e) => setQaExtractId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white text-xs"
              >
                <option value="">Select an extracted file...</option>
                {extracts.map((ext) => (
                  <option key={ext.id} value={ext.id}>
                    {ext.fileName}
                  </option>
                ))}
              </select>
            </label>
            <form onSubmit={handleAskQa} className="space-y-3">
              <textarea
                rows={3}
                value={qaQuestion}
                onChange={(e) => setQaQuestion(e.target.value)}
                placeholder="e.g. Which SP codes cover persuasive writing in Week 14?"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={qaBusy || !qaExtractId || !health?.geminiConfigured}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                {qaBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Ask Gemini
              </button>
            </form>
            {qaAnswer && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <div className="font-semibold text-slate-900">Answer from {qaAnswer.fileName}</div>
                <div className="text-slate-700 whitespace-pre-line leading-relaxed">{qaAnswer.answer}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'saved' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Load from Existing RPH</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rphs.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{r.topic}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {r.form} • {r.className} • {r.subject} • {r.date}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      language: r.language,
                      subject: r.subject,
                      form: r.form,
                      className: r.className,
                      date: r.date,
                      day: r.day,
                      timeStart: r.timeStart,
                      timeEnd: r.timeEnd,
                      week: r.week,
                      theme: r.theme,
                      topic: r.topic,
                      focusSkills: r.focusSkills,
                      contentStandards: r.contentStandards,
                      learningStandards: r.learningStandards,
                      learningObjectives: r.learningObjectives.join('\n'),
                      successCriteria: r.successCriteria.join('\n'),
                      bbm: r.bbm.join(', '),
                      emk: r.emk.join(', '),
                      pak21: r.pak21.join(', '),
                      hots: r.hots.join(', '),
                      differentiation: `Remedial: ${r.differentiation.remedial}\nEnrichment: ${r.differentiation.enrichment}`,
                      notes: r.notes || '',
                    });
                    setTab('manual');
                    onToast('info', 'Loaded into form', 'Adjust class/date and generate or create draft.');
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Load
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
