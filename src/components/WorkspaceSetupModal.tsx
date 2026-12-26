import { Cloud, ExternalLink, X } from 'lucide-react';

interface WorkspaceSetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function WorkspaceSetupModal({ open, onClose }: WorkspaceSetupModalProps) {
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Optional Google Workspace Sync</h3>
              <p className="text-xs text-slate-500">Not required for self-hosted Local-First mode.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-600">
          <p>
            RPH Studio already saves everything locally in <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">data/rph-studio.json</code> and supports <strong>A4 PDF Print</strong>, <strong>Word (.doc)</strong>, <strong>CSV/Excel</strong>, and <strong>JSON backups</strong> with zero setup.
          </p>
          <p>
            To also export directly to <strong>Google Docs</strong>, <strong>Google Sheets</strong>, or <strong>Gmail Drafts</strong>:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5 text-xs leading-relaxed">
            <li>Open Google Cloud Console and create an OAuth 2.0 Client ID (Web application).</li>
            <li>Add <code className="bg-slate-100 px-1 rounded">http://localhost:3000</code> to Authorized JavaScript origins.</li>
            <li>Enable the Drive, Docs, Sheets, and Gmail APIs in that project.</li>
            <li>Add the client ID to your <code className="bg-slate-100 px-1 rounded">.env</code> file and rebuild/restart:</li>
          </ol>
          <pre className="rounded-xl bg-slate-900 text-emerald-300 p-3 text-xs overflow-x-auto font-mono">
{`VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=your-optional-picker-key`}
          </pre>
          <a
            href="https://console.cloud.google.com/apis/credentials"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Open Google Cloud Credentials <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex justify-end px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
