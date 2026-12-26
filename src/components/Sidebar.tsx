import {
  BookOpenCheck,
  Building2,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  FileEdit,
  Globe,
  HardDrive,
  LayoutDashboard,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { AppView, HealthStatus } from '../types/rph.ts';

interface SidebarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  batchCount: number;
  hasActiveRph: boolean;
  health: HealthStatus | null;
  workspaceConnected: boolean;
  onConnectWorkspace: () => void;
  onDisconnectWorkspace: () => void;
  onOpenProfile: () => void;
  onOpenWorkspaceSetup: () => void;
}

export function Sidebar({
  activeView,
  onChangeView,
  collapsed,
  onToggleCollapse,
  batchCount,
  hasActiveRph,
  health,
  workspaceConnected,
  onConnectWorkspace,
  onDisconnectWorkspace,
  onOpenProfile,
  onOpenWorkspaceSetup,
}: SidebarProps) {
  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    disabled?: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    { id: 'generate', label: 'Generate RPH', icon: <Wand2 className="w-4 h-4 shrink-0" /> },
    {
      id: 'editor',
      label: 'Preview & Editor',
      icon: <FileEdit className="w-4 h-4 shrink-0" />,
      badge: hasActiveRph ? undefined : '—',
    },
    {
      id: 'batch',
      label: 'Weekly Batch',
      icon: <CalendarRange className="w-4 h-4 shrink-0" />,
      badge: batchCount > 0 ? batchCount : undefined,
    },
    { id: 'search', label: 'Smart Search', icon: <Search className="w-4 h-4 shrink-0" /> },
    { id: 'research', label: 'Curriculum Research', icon: <Globe className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <aside
      className={`no-print shrink-0 border-r border-slate-200 bg-white flex flex-col transition-all duration-200 ${
        collapsed ? 'w-[68px]' : 'w-64'
      }`}
    >
      {/* Brand header */}
      <div className="h-16 px-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChangeView('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">RPH Studio</div>
              <div className="text-[11px] font-medium text-emerald-700 truncate">
                Self-Hosted • KPM
              </div>
            </div>
          )}
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 hidden md:flex"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="p-2.5 space-y-1 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
              }`}
            >
              <span className={active ? 'text-emerald-700' : 'text-slate-400'}>{item.icon}</span>
              {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
              {!collapsed && item.badge !== undefined && (
                <span
                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-emerald-200/60 text-emerald-900'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Status & Actions */}
      <div className="p-2.5 border-t border-slate-100 space-y-2">
        <button
          type="button"
          onClick={onOpenProfile}
          title="School & Teacher Profile"
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
        >
          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
          {!collapsed && <span className="truncate">School Profile</span>}
        </button>

        {!collapsed && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
                Local Storage
              </span>
              <span className="font-mono text-emerald-700 font-semibold">Active</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <Sparkles
                  className={`w-3.5 h-3.5 ${
                    health?.geminiConfigured ? 'text-emerald-600' : 'text-amber-500'
                  }`}
                />
                Gemini AI
              </span>
              <span
                className={`font-mono font-semibold ${
                  health?.geminiConfigured ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {health?.geminiConfigured ? 'Ready' : 'No key'}
              </span>
            </div>
          </div>
        )}

        {health?.workspaceConfigured ? (
          <button
            type="button"
            onClick={workspaceConnected ? onDisconnectWorkspace : onConnectWorkspace}
            className={`w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
              workspaceConnected
                ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
            title={workspaceConnected ? 'Disconnect Google Workspace' : 'Connect Google Workspace'}
          >
            {workspaceConnected ? (
              <Cloud className="w-4 h-4 text-sky-600 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-slate-400 shrink-0" />
            )}
            {!collapsed && (
              <span className="truncate">
                {workspaceConnected ? 'Google Connected' : 'Connect Google'}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenWorkspaceSetup}
            className="w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium border border-dashed border-slate-300 text-slate-500 hover:text-slate-800 hover:border-slate-400 transition"
            title="Optional Google Workspace Setup"
          >
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">Google Sync (Optional)</span>}
          </button>
        )}
      </div>
    </aside>
  );
}
