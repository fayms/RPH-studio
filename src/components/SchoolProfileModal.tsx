import { useEffect, useState } from 'react';
import { Building2, Save, X } from 'lucide-react';
import type { SchoolTeacherProfile } from '../types/rph.ts';
import { KPM_FORMS, KPM_SUBJECTS } from '../lib/kpmCorpus.ts';

interface SchoolProfileModalProps {
  open: boolean;
  profile: SchoolTeacherProfile;
  onSave: (profile: SchoolTeacherProfile) => Promise<void>;
  onClose: () => void;
}

export function SchoolProfileModal({ open, profile, onSave, onClose }: SchoolProfileModalProps) {
  const [draft, setDraft] = useState<SchoolTeacherProfile>(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setDraft(profile);
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">School Header & Signature Block</h3>
              <p className="text-xs text-slate-500">
                Appears on A4 PDF printouts, Word (.doc) exports, and Google Docs.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label className="sm:col-span-2 block">
            <span className="text-xs font-semibold text-slate-700">School Name</span>
            <input
              type="text"
              value={draft.schoolName}
              onChange={(e) => setDraft({ ...draft, schoolName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              placeholder="SMK Seri Harmoni"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">School Code</span>
            <input
              type="text"
              value={draft.schoolCode}
              onChange={(e) => setDraft({ ...draft, schoolCode: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
              placeholder="BEA0001"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">PPD / State</span>
            <input
              type="text"
              value={draft.district}
              onChange={(e) => setDraft({ ...draft, district: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
              placeholder="PPD Petaling Utama, Selangor"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Teacher Name</span>
            <input
              type="text"
              value={draft.teacherName}
              onChange={(e) => setDraft({ ...draft, teacherName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Teacher Role / Title</span>
            <input
              type="text"
              value={draft.teacherRole}
              onChange={(e) => setDraft({ ...draft, teacherRole: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Checker (Ketua Panitia / GKMP)</span>
            <input
              type="text"
              value={draft.headOfPanelName}
              onChange={(e) => setDraft({ ...draft, headOfPanelName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Checker Title</span>
            <input
              type="text"
              value={draft.headOfPanelTitle}
              onChange={(e) => setDraft({ ...draft, headOfPanelTitle: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </label>
          <label className="sm:col-span-2 block">
            <span className="text-xs font-semibold text-slate-700">Principal / Pengetua (Optional)</span>
            <input
              type="text"
              value={draft.principalName}
              onChange={(e) => setDraft({ ...draft, principalName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </label>

          <div className="sm:col-span-2 border-t border-slate-100 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Default Language</span>
              <select
                value={draft.defaultLanguage}
                onChange={(e) =>
                  setDraft({ ...draft, defaultLanguage: e.target.value === 'BM' ? 'BM' : 'EN' })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="EN">English (EN)</option>
                <option value="BM">Bahasa Melayu (BM)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Default Form</span>
              <select
                value={draft.defaultForm}
                onChange={(e) => setDraft({ ...draft, defaultForm: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {KPM_FORMS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Default Subject</span>
              <select
                value={draft.defaultSubject}
                onChange={(e) => setDraft({ ...draft, defaultSubject: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {KPM_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
