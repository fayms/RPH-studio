import { useEffect, useState } from 'react';
import { CopyPlus, Sparkles, X } from 'lucide-react';
import type { GeneratedRph } from '../types/rph.ts';
import { KPM_FORMS } from '../lib/kpmCorpus.ts';

interface DuplicateAdaptModalProps {
  open: boolean;
  sourceRph: GeneratedRph | null;
  geminiConfigured: boolean;
  onConfirm: (params: {
    sourceRph: GeneratedRph;
    targetClassName: string;
    targetForm: string;
    targetDate: string;
    targetTimeStart: string;
    targetTimeEnd: string;
    proficiencyLevel: 'remedial' | 'intermediate' | 'advanced';
    customNotes: string;
    useAi: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export function DuplicateAdaptModal({
  open,
  sourceRph,
  geminiConfigured,
  onConfirm,
  onClose,
}: DuplicateAdaptModalProps) {
  const [targetClassName, setTargetClassName] = useState('');
  const [targetForm, setTargetForm] = useState('Tingkatan 4');
  const [targetDate, setTargetDate] = useState('');
  const [targetTimeStart, setTargetTimeStart] = useState('09:30');
  const [targetTimeEnd, setTargetTimeEnd] = useState('10:30');
  const [proficiencyLevel, setProficiencyLevel] = useState<'remedial' | 'intermediate' | 'advanced'>('intermediate');
  const [customNotes, setCustomNotes] = useState('');
  const [useAi, setUseAi] = useState(geminiConfigured);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && sourceRph) {
      setTargetClassName(`${sourceRph.className} (Copy)`);
      setTargetForm(sourceRph.form);
      setTargetDate(sourceRph.date);
      setTargetTimeStart(sourceRph.timeStart);
      setTargetTimeEnd(sourceRph.timeEnd);
      setProficiencyLevel('intermediate');
      setCustomNotes('');
      setUseAi(geminiConfigured);
    }
  }, [open, sourceRph, geminiConfigured]);

  if (!open || !sourceRph) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onConfirm({
        sourceRph,
        targetClassName,
        targetForm,
        targetDate,
        targetTimeStart,
        targetTimeEnd,
        proficiencyLevel,
        customNotes,
        useAi: useAi && geminiConfigured,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CopyPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Duplicate & Adapt for Another Class</h3>
              <p className="text-xs text-slate-500 truncate max-w-xs">{sourceRph.topic}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Target Form</span>
            <select
              value={targetForm}
              onChange={(e) => setTargetForm(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              {KPM_FORMS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Target Class Name</span>
            <input
              type="text"
              required
              value={targetClassName}
              onChange={(e) => setTargetClassName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="e.g. 4 Bestari"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Target Date</span>
            <input
              type="date"
              required
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Start</span>
              <input
                type="time"
                value={targetTimeStart}
                onChange={(e) => setTargetTimeStart(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">End</span>
              <input
                type="time"
                value={targetTimeEnd}
                onChange={(e) => setTargetTimeEnd(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2"
              />
            </label>
          </div>

          <div className="sm:col-span-2">
            <span className="text-xs font-semibold text-slate-700 block mb-1.5">Class Proficiency Level</span>
            <div className="grid grid-cols-3 gap-2">
              {(['remedial', 'intermediate', 'advanced'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setProficiencyLevel(level)}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold capitalize transition ${
                    proficiencyLevel === level
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <label className="sm:col-span-2 block">
            <span className="text-xs font-semibold text-slate-700">Adaptation Notes (Optional)</span>
            <textarea
              rows={2}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="e.g. Shorter writing frame, extra bilingual glossaries, focus on speaking confidence..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </label>

          <label className="sm:col-span-2 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={useAi && geminiConfigured}
              disabled={!geminiConfigured}
              onChange={(e) => setUseAi(e.target.checked)}
              className="mt-0.5 accent-emerald-600"
            />
            <div className="text-xs">
              <span className="font-semibold text-slate-900 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Differentiate activities with Gemini AI
              </span>
              <p className="text-slate-500 mt-0.5">
                {geminiConfigured
                  ? 'Automatically adjusts pacing, scaffolding, and tasks for the selected class proficiency.'
                  : 'GEMINI_API_KEY not set — will perform an instant exact duplicate instead.'}
              </p>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? 'Adapting...' : useAi && geminiConfigured ? 'Adapt with AI' : 'Duplicate RPH'}
          </button>
        </div>
      </form>
    </div>
  );
}
