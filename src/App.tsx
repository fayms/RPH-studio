import { useCallback, useEffect, useState } from 'react';
import { Loader2, Menu } from 'lucide-react';
import type {
  AppView,
  CurriculumExtract,
  GeneratedRph,
  HealthStatus,
  LocalDatabaseState,
  RphFormInput,
  SchoolTeacherProfile,
  ToastMessage,
} from './types/rph.ts';
import { apiClient } from './lib/apiClient.ts';
import {
  connectGoogleWorkspace,
  disconnectGoogleWorkspace,
  getAccessToken,
} from './lib/googleWorkspaceAuth.ts';
import { generateId } from './lib/rphUtils.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { DashboardHome } from './components/DashboardHome.tsx';
import { GenerateRphWorkspace } from './components/GenerateRphWorkspace.tsx';
import { RphPreviewEditor } from './components/RphPreviewEditor.tsx';
import { WeeklyBatchView } from './components/WeeklyBatchView.tsx';
import { SmartSearchView } from './components/SmartSearchView.tsx';
import { CurriculumResearchView } from './components/CurriculumResearchView.tsx';
import { A4PrintSheet } from './components/A4PrintSheet.tsx';
import { SchoolProfileModal } from './components/SchoolProfileModal.tsx';
import { DuplicateAdaptModal } from './components/DuplicateAdaptModal.tsx';
import { ConfirmModal } from './components/ConfirmModal.tsx';
import { WorkspaceSetupModal } from './components/WorkspaceSetupModal.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  action: () => Promise<void>;
}

export default function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [dbState, setDbState] = useState<LocalDatabaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeRphId, setActiveRphId] = useState<string | null>(null);
  const [generatorPrefill, setGeneratorPrefill] = useState<Partial<RphFormInput> | null>(null);
  const [printPayload, setPrintPayload] = useState<{ rphs: GeneratedRph[]; label?: string }>({
    rphs: [],
  });

  const [profileOpen, setProfileOpen] = useState(false);
  const [workspaceSetupOpen, setWorkspaceSetupOpen] = useState(false);
  const [duplicateSource, setDuplicateSource] = useState<GeneratedRph | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [workspaceConnected, setWorkspaceConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  useEffect(() => {
    const init = async () => {
      try {
        const [h, st] = await Promise.all([apiClient.getHealth(), apiClient.getLocalState()]);
        setHealth(h);
        setDbState(st);
        if (st.rphs.length > 0) setActiveRphId(st.rphs[0].id);
      } catch (err) {
        setLoadError((err as Error).message || 'Could not reach the local RPH Studio server.');
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, []);

  const triggerPrint = (rphs: GeneratedRph[], label?: string) => {
    setPrintPayload({ rphs, label });
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleSaveRph = async (rph: GeneratedRph) => {
    const saved = await apiClient.saveRph(rph);
    setDbState((prev) => {
      if (!prev) return prev;
      const idx = prev.rphs.findIndex((r) => r.id === saved.id);
      const nextRphs = idx >= 0 ? prev.rphs.map((r, i) => (i === idx ? saved : r)) : [saved, ...prev.rphs];
      return { ...prev, rphs: nextRphs };
    });
    setActiveRphId(saved.id);
    pushToast('success', 'RPH saved locally');
  };

  const handleGeneratedRph = async (rph: GeneratedRph) => {
    await handleSaveRph(rph);
    setActiveView('editor');
  };

  const handleDeleteRph = (rph: GeneratedRph) => {
    setConfirmState({
      title: 'Delete RPH?',
      description: `This will permanently remove "${rph.topic}" (${rph.className}, ${rph.date}) from your local library.`,
      confirmLabel: 'Delete',
      danger: true,
      action: async () => {
        await apiClient.deleteRph(rph.id);
        setDbState((prev) => {
          if (!prev) return prev;
          const rphs = prev.rphs.filter((r) => r.id !== rph.id);
          const weeklyBatchIds = prev.weeklyBatchIds.filter((id) => id !== rph.id);
          return { ...prev, rphs, weeklyBatchIds };
        });
        if (activeRphId === rph.id) {
          setActiveRphId(null);
        }
        pushToast('info', 'RPH deleted');
      },
    });
  };

  const handleToggleBatch = async (rphId: string) => {
    if (!dbState) return;
    const exists = dbState.weeklyBatchIds.includes(rphId);
    const nextIds = exists
      ? dbState.weeklyBatchIds.filter((id) => id !== rphId)
      : [...dbState.weeklyBatchIds, rphId];
    const updated = await apiClient.saveWeeklyBatch(nextIds, dbState.weeklyBatchLabel);
    setDbState((prev) => (prev ? { ...prev, ...updated } : prev));
    pushToast('info', exists ? 'Removed from weekly batch' : 'Added to weekly batch');
  };

  const handleSaveBatch = async (ids: string[], label: string) => {
    const updated = await apiClient.saveWeeklyBatch(ids, label);
    setDbState((prev) => (prev ? { ...prev, ...updated } : prev));
    pushToast('success', 'Weekly batch updated');
  };

  const handleSaveProfile = async (profile: SchoolTeacherProfile) => {
    const saved = await apiClient.updateProfile(profile);
    setDbState((prev) => (prev ? { ...prev, profile: saved } : prev));
    pushToast('success', 'School header & signature block saved');
  };

  const handleDuplicateConfirm = async (params: {
    sourceRph: GeneratedRph;
    targetClassName: string;
    targetForm: string;
    targetDate: string;
    targetTimeStart: string;
    targetTimeEnd: string;
    proficiencyLevel: 'remedial' | 'intermediate' | 'advanced';
    customNotes: string;
    useAi: boolean;
  }) => {
    const adapted = await apiClient.adaptRph(params);
    await handleSaveRph(adapted);
    setActiveView('editor');
    pushToast(
      'success',
      params.useAi ? 'RPH adapted with Gemini AI' : 'RPH duplicated',
      `Created draft for ${adapted.className}`
    );
  };

  const handleRestoreBackup = async (backup: LocalDatabaseState) => {
    setConfirmState({
      title: 'Restore JSON backup?',
      description: `This will replace your current local library with ${backup.rphs?.length || 0} RPH(s) from the backup file.`,
      confirmLabel: 'Restore Backup',
      action: async () => {
        const restored = await apiClient.restoreBackup(backup);
        setDbState(restored);
        setActiveRphId(restored.rphs[0]?.id || null);
        pushToast('success', 'Backup restored', `${restored.rphs.length} RPHs loaded.`);
      },
    });
  };

  const handleConnectWorkspace = async () => {
    try {
      await connectGoogleWorkspace();
      setWorkspaceConnected(true);
      pushToast('success', 'Google Workspace connected', 'Access token kept in memory only.');
    } catch (err) {
      pushToast('error', 'Google sign-in failed', (err as Error).message);
    }
  };

  const handleDisconnectWorkspace = () => {
    disconnectGoogleWorkspace();
    setWorkspaceConnected(false);
    pushToast('info', 'Disconnected Google Workspace');
  };

  const requireToken = () => {
    const token = getAccessToken();
    if (!token) {
      setWorkspaceConnected(false);
      pushToast('warning', 'Session expired', 'Please reconnect Google Workspace.');
      return null;
    }
    return token;
  };

  const handleWorkspaceExportDoc = (rph: GeneratedRph) => {
    if (!dbState) return;
    setConfirmState({
      title: 'Export to Google Docs?',
      description: `Create a new Google Doc in your Drive for "${rph.topic}" (${rph.className}).`,
      confirmLabel: 'Create Google Doc',
      action: async () => {
        const token = requireToken();
        if (!token) return;
        const res = await apiClient.exportToGoogleDoc(token, rph, dbState.profile);
        await handleSaveRph({
          ...rph,
          workspaceSync: { ...rph.workspaceSync, docId: res.docId, docUrl: res.docUrl },
        });
        pushToast('success', 'Google Doc created', res.docUrl);
      },
    });
  };

  const handleWorkspaceAppendSheet = (rphs: GeneratedRph[]) => {
    setConfirmState({
      title: 'Sync to Google Sheets?',
      description: `Create a new RPH Tracker spreadsheet (or append ${rphs.length} row(s)) in your Google Drive.`,
      confirmLabel: 'Sync Sheet',
      action: async () => {
        const token = requireToken();
        if (!token) return;
        const existingSheetId = rphs[0]?.workspaceSync?.spreadsheetId;
        const res = await apiClient.appendToGoogleSheet(token, rphs, existingSheetId);
        pushToast('success', `Synced ${res.rowsAppended} row(s) to Google Sheets`, res.spreadsheetUrl);
      },
    });
  };

  const handleWorkspaceGmailDraft = (rph: GeneratedRph) => {
    const recipient = window.prompt('Enter recipient email (e.g., Ketua Panitia or your own email):');
    if (!recipient?.trim()) return;
    setConfirmState({
      title: 'Create Gmail Draft?',
      description: `Save a draft email summarizing "${rph.topic}" addressed to ${recipient.trim()}.`,
      confirmLabel: 'Create Draft',
      action: async () => {
        const token = requireToken();
        if (!token) return;
        await apiClient.createGmailDraft(token, {
          to: recipient.trim(),
          rph,
          docUrl: rph.workspaceSync?.docUrl,
          sendNow: false,
        });
        pushToast('success', 'Gmail draft created', `Addressed to ${recipient.trim()}`);
      },
    });
  };

  const runConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
    } catch (err) {
      pushToast('error', 'Action failed', (err as Error).message);
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
        Loading local RPH Studio...
      </div>
    );
  }

  if (loadError || !dbState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 space-y-2 text-center shadow-sm">
          <div className="text-base font-bold text-rose-700">Failed to connect to local server</div>
          <p className="text-xs text-slate-600">{loadError}</p>
        </div>
      </div>
    );
  }

  const activeRph = dbState.rphs.find((r) => r.id === activeRphId) || dbState.rphs[0] || null;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <Sidebar
          activeView={activeView}
          onChangeView={setActiveView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          batchCount={dbState.weeklyBatchIds.length}
          hasActiveRph={Boolean(activeRph)}
          health={health}
          workspaceConnected={workspaceConnected}
          onConnectWorkspace={handleConnectWorkspace}
          onDisconnectWorkspace={handleDisconnectWorkspace}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenWorkspaceSetup={() => setWorkspaceSetupOpen(true)}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-50 flex">
            <Sidebar
              activeView={activeView}
              onChangeView={(v) => {
                setActiveView(v);
                setMobileMenuOpen(false);
              }}
              collapsed={false}
              onToggleCollapse={() => setMobileMenuOpen(false)}
              batchCount={dbState.weeklyBatchIds.length}
              hasActiveRph={Boolean(activeRph)}
              health={health}
              workspaceConnected={workspaceConnected}
              onConnectWorkspace={handleConnectWorkspace}
              onDisconnectWorkspace={handleDisconnectWorkspace}
              onOpenProfile={() => {
                setMobileMenuOpen(false);
                setProfileOpen(true);
              }}
              onOpenWorkspaceSetup={() => {
                setMobileMenuOpen(false);
                setWorkspaceSetupOpen(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="no-print flex-1 flex flex-col min-w-0">
        <header className="md:hidden h-14 px-4 border-b border-slate-200 bg-white flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">RPH Studio</span>
          <span className="text-[10px] font-mono text-emerald-700 font-semibold">LOCAL</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardHome
              state={dbState}
              health={health}
              onNewRph={() => setActiveView('generate')}
              onEditRph={(rph) => {
                setActiveRphId(rph.id);
                setActiveView('editor');
              }}
              onDuplicateRph={(rph) => setDuplicateSource(rph)}
              onDeleteRph={handleDeleteRph}
              onToggleBatch={(id) => void handleToggleBatch(id)}
              onPrintRph={(rph) => triggerPrint([rph])}
              onOpenBatch={() => setActiveView('batch')}
              onOpenProfile={() => setProfileOpen(true)}
              onRestoreBackup={handleRestoreBackup}
            />
          )}

          {activeView === 'generate' && (
            <GenerateRphWorkspace
              profile={dbState.profile}
              rphs={dbState.rphs}
              extracts={dbState.extracts}
              health={health}
              prefill={generatorPrefill}
              onClearPrefill={() => setGeneratorPrefill(null)}
              onGenerated={handleGeneratedRph}
              onExtractAdded={(ext: CurriculumExtract) =>
                setDbState((prev) => (prev ? { ...prev, extracts: [ext, ...prev.extracts] } : prev))
              }
              onExtractDeleted={async (id) => {
                await apiClient.deleteExtract(id);
                setDbState((prev) =>
                  prev ? { ...prev, extracts: prev.extracts.filter((e) => e.id !== id) } : prev
                );
                pushToast('info', 'Extract removed');
              }}
              onToast={pushToast}
            />
          )}

          {activeView === 'editor' && (
            <RphPreviewEditor
              rph={activeRph}
              profile={dbState.profile}
              inBatch={Boolean(activeRph && dbState.weeklyBatchIds.includes(activeRph.id))}
              workspaceConnected={workspaceConnected}
              onSave={handleSaveRph}
              onDuplicate={(rph) => setDuplicateSource(rph)}
              onToggleBatch={(id) => void handleToggleBatch(id)}
              onPrint={(rph) => triggerPrint([rph])}
              onOpenProfile={() => setProfileOpen(true)}
              onWorkspaceExportDoc={handleWorkspaceExportDoc}
              onWorkspaceAppendSheet={(rph) => handleWorkspaceAppendSheet([rph])}
              onWorkspaceGmailDraft={handleWorkspaceGmailDraft}
              onOpenWorkspaceSetup={() => setWorkspaceSetupOpen(true)}
              onGoGenerate={() => setActiveView('generate')}
            />
          )}

          {activeView === 'batch' && (
            <WeeklyBatchView
              allRphs={dbState.rphs}
              batchIds={dbState.weeklyBatchIds}
              batchLabel={dbState.weeklyBatchLabel}
              profile={dbState.profile}
              workspaceConnected={workspaceConnected}
              onSaveBatch={handleSaveBatch}
              onEditRph={(rph) => {
                setActiveRphId(rph.id);
                setActiveView('editor');
              }}
              onPrintBatch={(rphs, label) => triggerPrint(rphs, label)}
              onSyncBatchToSheet={handleWorkspaceAppendSheet}
            />
          )}

          {activeView === 'search' && (
            <SmartSearchView
              health={health}
              onLoadIntoGenerator={(prefill) => {
                setGeneratorPrefill(prefill);
                setActiveView('generate');
              }}
              onToast={pushToast}
            />
          )}

          {activeView === 'research' && (
            <CurriculumResearchView
              health={health}
              onSendToNotes={(notes) => {
                setGeneratorPrefill({ notes });
                setActiveView('generate');
                pushToast('info', 'Sent to Generate RPH notes');
              }}
              onToast={pushToast}
            />
          )}
        </main>
      </div>

      {/* Hidden A4 Print Layer */}
      <A4PrintSheet
        rphs={printPayload.rphs}
        profile={dbState.profile}
        packTitle={printPayload.label}
      />

      {/* Modals */}
      <SchoolProfileModal
        open={profileOpen}
        profile={dbState.profile}
        onSave={handleSaveProfile}
        onClose={() => setProfileOpen(false)}
      />

      <DuplicateAdaptModal
        open={Boolean(duplicateSource)}
        sourceRph={duplicateSource}
        geminiConfigured={Boolean(health?.geminiConfigured)}
        onConfirm={handleDuplicateConfirm}
        onClose={() => setDuplicateSource(null)}
      />

      <WorkspaceSetupModal
        open={workspaceSetupOpen}
        onClose={() => setWorkspaceSetupOpen(false)}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        busy={confirmBusy}
        onConfirm={() => void runConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
