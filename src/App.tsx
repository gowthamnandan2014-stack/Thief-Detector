import { useCallback, useState } from 'react';
import { History, Info, Mic, MicOff, Settings, Shield } from 'lucide-react';
import { AboutView } from './components/AboutView';
import { HistoryView } from './components/HistoryView';
import { MonitorDashboard } from './components/MonitorDashboard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { ShieldLogo } from './components/ShieldLogo';
import { ThiefAlertOverlay } from './components/ThiefAlertOverlay';
import { useAcousticMonitor } from './hooks/useAcousticMonitor';
import { NavTab, SecurityEvent, SecuritySettings } from './types/security';
import {
  BrowserNotificationPermission,
  getNotificationPermission,
  requestNotificationPermission,
} from './utils/notifications';
import {
  DEFAULT_SETTINGS,
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
} from './utils/storage';

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.ElementType }[] = [
  { id: 'monitor', label: 'Monitor', Icon: Shield },
  { id: 'history', label: 'History', Icon: History },
  { id: 'settings', label: 'Settings', Icon: Settings },
  { id: 'about', label: 'About', Icon: Info },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('monitor');
  const [settings, setSettings] = useState<SecuritySettings>(() => loadSettings());
  const [history, setHistory] = useState<SecurityEvent[]>(() => loadHistory());
  const [activeAlert, setActiveAlert] = useState<SecurityEvent | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getNotificationPermission());

  const handleAlertTriggered = useCallback((newEvent: SecurityEvent) => {
    setActiveAlert(newEvent);
    setHistory((prev) => {
      const updated = [newEvent, ...prev].slice(0, 200);
      saveHistory(updated);
      return updated;
    });
  }, []);

  const monitor = useAcousticMonitor({
    settings,
    onAlertTriggered: handleAlertTriggered,
  });

  const systemState = monitor.computeSystemState(activeAlert !== null);

  const handleUpdateSettings = useCallback((patch: Partial<SecuritySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    saveSettings(DEFAULT_SETTINGS);
  }, []);

  const handleDismissAlert = useCallback((eventId: string) => {
    setActiveAlert((curr) => (curr?.id === eventId ? null : curr));
    setHistory((prev) => {
      const updated = prev.map((ev) =>
        ev.id === eventId ? { ...ev, status: 'Dismissed' as const } : ev
      );
      saveHistory(updated);
      return updated;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
    setActiveAlert(null);
  }, []);

  const handleRequestNotification = useCallback(async () => {
    const perm = await requestNotificationPermission();
    setNotificationPermission(perm);
    return perm;
  }, []);

  const activeAlertsCount = history.filter((ev) => ev.status === 'Active').length;

  return (
    <div className="min-h-dvh flex flex-col bg-[#060B14] text-slate-100">
      {/* Top Navigation Bar (Strict 3-zone contract) */}
      <header className="border-b border-slate-800/90 bg-[#080E1A]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('monitor')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <ShieldLogo
              variant={
                systemState === 'alert'
                  ? 'alert'
                  : monitor.isDetecting
                  ? 'emerald'
                  : 'muted'
              }
              size={32}
            />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              HOMEGUARD AI
            </span>
          </button>

          {/* Zone 2: Desktop Single-line Text Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-emerald-400'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <span>{label}</span>
                  {id === 'history' && activeAlertsCount > 0 && (
                    <span className="ml-1.5 font-mono text-xs text-red-400 tabular-nums">
                      ({activeAlertsCount})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {monitor.isDetecting ? (
              <button
                type="button"
                onClick={monitor.stopDetection}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-red-500/50 bg-red-600/20 px-4 py-2 text-xs sm:text-sm font-semibold text-red-200 transition-colors hover:bg-red-600/35 whitespace-nowrap shrink-0"
              >
                <MicOff className="w-4 h-4 shrink-0" />
                <span>Stop Detection</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={monitor.startDetection}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>Start Detection</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Secondary Context & Branding Strip */}
      <div className="border-b border-slate-800/60 bg-[#060B14]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
            <span className="font-semibold tracking-wide text-emerald-400">
              INTELLIGENT HOME SECURITY
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-300">DESIGNED BY PARDHU</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-slate-400">
              100% Local Browser Acoustic Analysis
            </span>
          </div>

          <div className="flex items-center gap-3">
            <PWAInstallButton compact />
          </div>
        </div>
      </div>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 md:pb-10">
        {activeTab === 'monitor' && (
          <MonitorDashboard
            systemState={systemState}
            isDetecting={monitor.isDetecting}
            micStatus={monitor.micStatus}
            errorMessage={monitor.errorMessage}
            telemetry={monitor.telemetry}
            cooldownRemainingSec={monitor.cooldownRemainingSec}
            sampleRateHz={monitor.sampleRateHz}
            notificationPermission={notificationPermission}
            settings={settings}
            history={history}
            subscribeFrame={monitor.subscribeFrame}
            onStartDetection={monitor.startDetection}
            onStopDetection={monitor.stopDetection}
            onResetCooldown={monitor.resetCooldown}
            onUpdateSensitivity={(val) => handleUpdateSettings({ sensitivity: val })}
            onRequestNotification={handleRequestNotification}
            onNavigate={setActiveTab}
            onDismissEvent={handleDismissAlert}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            onClearHistory={handleClearHistory}
            onDismissEvent={handleDismissAlert}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            micStatus={monitor.micStatus}
            micPermissionState={monitor.micPermissionState}
            isDetecting={monitor.isDetecting}
            notificationPermission={notificationPermission}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={handleResetSettings}
            onStartDetection={monitor.startDetection}
            onStopDetection={monitor.stopDetection}
            onRequestNotification={handleRequestNotification}
          />
        )}

        {activeTab === 'about' && <AboutView />}
      </main>

      {/* Quiet Desktop/Tablet Footer */}
      <footer className="hidden md:block border-t border-slate-800/70 bg-[#080E1A]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 text-xs text-slate-400 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-slate-200">HOMEGUARD AI</span>
            <span aria-hidden="true">·</span>
            <span>INTELLIGENT HOME SECURITY</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">DESIGNED BY PARDHU</span>
          </div>
          <div>Local Web Audio processing · No audio uploaded or recorded</div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Single fixed element on mobile, <= 8% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-[#080E1A]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{label}</span>
                {id === 'history' && activeAlertsCount > 0 && (
                  <span className="absolute top-1.5 right-1/4 font-mono text-[10px] font-bold text-red-400 tabular-nums">
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Dramatic Thief-Style Security Warning Modal */}
      <ThiefAlertOverlay alertEvent={activeAlert} onDismiss={handleDismissAlert} />

      {/* Offline PWA Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}
