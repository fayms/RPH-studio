import { useEffect, useState } from 'react';
import { ArrowRight, ImagePlus, Loader2, Search, Sparkles } from 'lucide-react';
import type { HealthStatus, RphFormInput, SmartSearchResult } from '../types/rph.ts';
import { apiClient } from '../lib/apiClient.ts';

interface SmartSearchViewProps {
  health: HealthStatus | null;
  onLoadIntoGenerator: (prefill: Partial<RphFormInput>) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, desc?: string) => void;
}

export function SmartSearchView({
  health,
  onLoadIntoGenerator,
  onToast,
}: SmartSearchViewProps) {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'rph' | 'extract' | 'corpus'>('all');
  const [results, setResults] = useState<SmartSearchResult[]>([]);
  const [aiNote, setAiNote] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const runSearch = async (useAi = false, image?: File) => {
    setLoading(true);
    try {
      const resp = await apiClient.smartSearch({
        query: query.trim(),
        sourceFilter,
        useAi,
        image,
      });
      setResults(resp.results);
      setAiNote(resp.aiNote);
    } catch (err) {
      onToast('error', 'Search failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch(false);
  }, [sourceFilter]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void runSearch(true, file);
  };

  const badgeColors = {
    rph: 'bg-emerald-100 text-emerald-800',
    extract: 'bg-sky-100 text-sky-800',
    corpus: 'bg-slate-200 text-slate-800',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Smart Search & DSKP Matcher</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Search across your local RPH library, uploaded DSKP extracts, and built-in KSSM secondary corpus — even without an API key.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(false);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. argumentative essay, garis lurus, kadar denyutan nadi, PAK-21..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin inline" /> : 'Search'}
          </button>
          <button
            type="button"
            disabled={loading || !health?.geminiConfigured}
            onClick={() => void runSearch(true)}
            title={
              health?.geminiConfigured
                ? 'Include Gemini AI recommendation'
                : 'Configure GEMINI_API_KEY for AI semantic tips'
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            AI Match
          </button>
          <label
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
              health?.geminiConfigured
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-slate-200 bg-slate-100 text-slate-400 pointer-events-none'
            }`}
            title="Match a textbook page photo (requires GEMINI_API_KEY)"
          >
            <ImagePlus className="w-4 h-4" />
            <span className="hidden sm:inline">Photo</span>
            <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
          </label>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {([
            ['all', 'All Sources'],
            ['rph', 'Saved RPHs'],
            ['extract', 'Uploaded Extracts'],
            ['corpus', 'KPM DSKP Corpus'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSourceFilter(key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                sourceFilter === key
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {aiNote && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>{aiNote}</div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {results.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No matches found. Try broader keywords like <code className="bg-slate-100 px-1 rounded">writing</code>, <code className="bg-slate-100 px-1 rounded">Sains</code>, or <code className="bg-slate-100 px-1 rounded">Tingkatan 4</code>.
          </div>
        ) : (
          results.map((res) => (
            <div
              key={res.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${badgeColors[res.source]}`}
                  >
                    {res.source === 'corpus' ? 'KPM DSKP' : res.source}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {res.language}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900">{res.title}</div>
                <div className="text-xs text-slate-500">{res.subtitle}</div>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{res.snippet}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onLoadIntoGenerator({
                    language: res.language,
                    subject: res.subject || undefined,
                    form: res.form || undefined,
                    theme: res.theme || '',
                    topic: res.topic || res.title,
                    focusSkills: res.focusSkills || '',
                    contentStandards: res.contentStandards || '',
                    learningStandards: res.learningStandards || '',
                  })
                }
                className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
              >
                Load into Generator
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
