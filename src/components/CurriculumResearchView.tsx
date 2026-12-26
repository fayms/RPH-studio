import { useState } from 'react';
import { ExternalLink, Globe, Loader2, Send, Sparkles } from 'lucide-react';
import type { HealthStatus, ResearchResult, RphLanguage } from '../types/rph.ts';
import { apiClient } from '../lib/apiClient.ts';

interface CurriculumResearchViewProps {
  health: HealthStatus | null;
  onSendToNotes: (text: string) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, desc?: string) => void;
}

const QUICK_PROMPTS = [
  'PAK-21 activities for Tingkatan 4 English argumentative essay writing',
  'PBD TP5-TP6 differentiation ideas for KSSM Sains Tingkatan 4',
  'Teknik penulisan pendahuluan karangan respons terbuka BM Tingkatan 4',
  'Exit ticket formative assessment ideas for secondary Mathematics',
];

function renderInlineMarkdown(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-slate-100 font-mono text-[11px] text-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

// Pure React safe markdown renderer (no dangerouslySetInnerHTML)
function SafeMarkdownReport({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={`ul-${keyPrefix}`} className="list-disc pl-5 space-y-1 text-sm text-slate-700">
        {listItems.map((item, i) => (
          <li key={i}>{renderInlineMarkdown(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''));
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      listItems.push(line.replace(/^\d+\.\s+/, ''));
      return;
    }
    flushList(idx);
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={idx} className="text-sm font-bold text-slate-900 pt-2">
          {renderInlineMarkdown(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={idx} className="text-base font-bold text-emerald-900 pt-3 border-b border-slate-100 pb-1">
          {renderInlineMarkdown(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={idx} className="text-lg font-bold text-slate-900 pt-2">
          {renderInlineMarkdown(line.slice(2))}
        </h2>
      );
    } else {
      elements.push(
        <p key={idx} className="text-sm text-slate-700 leading-relaxed">
          {renderInlineMarkdown(line)}
        </p>
      );
    }
  });
  flushList(lines.length);

  return <div className="space-y-2.5">{elements}</div>;
}

export function CurriculumResearchView({
  health,
  onSendToNotes,
  onToast,
}: CurriculumResearchViewProps) {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState<RphLanguage>('EN');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResearchResult | null>(null);

  const runResearch = async (promptOverride?: string) => {
    const q = (promptOverride ?? query).trim();
    if (!q) return;
    if (promptOverride) setQuery(promptOverride);
    setLoading(true);
    try {
      const resp = await apiClient.research(q, language);
      setResult(resp);
    } catch (err) {
      onToast('error', 'Research failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Curriculum Research</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Free-tier Gemini web-grounded brief for KPM KSSM/CEFR ideas, PAK-21 strategies, and PBD differentiation. No paid Deep Research key required.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runResearch();
          }}
          className="space-y-3"
        >
          <textarea
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about KPM curriculum standards, active learning strategies, differentiation, or formative PBD ideas..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value === 'BM' ? 'BM' : 'EN')}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value="EN">Output in English (EN)</option>
              <option value="BM">Output in Bahasa Melayu (BM)</option>
            </select>
            <button
              type="submit"
              disabled={loading || !query.trim() || !health?.geminiConfigured}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Researching...
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4" />
                  Generate Brief
                </>
              )}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              disabled={loading || !health?.geminiConfigured}
              onClick={() => void runResearch(qp)}
              className="text-left px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 disabled:opacity-50 transition"
            >
              {qp}
            </button>
          ))}
        </div>
      </div>

      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-bold text-slate-900">Research Brief</span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold ${
                  result.grounded
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {result.grounded ? 'Web-Grounded' : result.model}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSendToNotes(result.answer.slice(0, 1200))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
            >
              <Send className="w-3.5 h-3.5" />
              Send to RPH Notes
            </button>
          </div>

          <SafeMarkdownReport text={result.answer} />

          {result.citations.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Sources & Citations
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.citations.map((c, idx) => (
                  <a
                    key={idx}
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                  >
                    <span className="truncate font-medium">{c.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
