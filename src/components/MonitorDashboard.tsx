import React from 'react';
import {
  Activity,
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Info,
  Mic,
  MicOff,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sliders,
  Volume2,
} from 'lucide-react';
import { FrameBufferSnapshot } from '../hooks/useAcousticMonitor';
import {
  LiveTelemetry,
  MicStatus,
  NavTab,
  SecurityEvent,
  SecuritySettings,
  SecuritySystemState,
} from '../types/security';
import { BrowserNotificationPermission } from '../utils/notifications';
import { WaveformVisualizer } from './WaveformVisualizer';

interface MonitorDashboardProps {
  systemState: SecuritySystemState;
  isDetecting: boolean;
  micStatus: MicStatus;
  errorMessage: string | null;
  telemetry: LiveTelemetry;
  cooldownRemainingSec: number;
  sampleRateHz: number | null;
  notificationPermission: BrowserNotificationPermission;
  settings: SecuritySettings;
  history: SecurityEvent[];
  subscribeFrame: (cb: (snap: FrameBufferSnapshot) => void) => () => void;
  onStartDetection: () => void;
  onStopDetection: () => void;
  onResetCooldown: () => void;
  onUpdateSensitivity: (val: number) => void;
  onRequestNotification: () => void;
  onNavigate: (tab: NavTab) => void;
  onDismissEvent: (id: string) => void;
}

export const MonitorDashboard: React.FC<MonitorDashboardProps> = ({
  systemState,
  isDetecting,
  micStatus,
  errorMessage,
  telemetry,
  cooldownRemainingSec,
  sampleRateHz,
  notificationPermission,
  settings,
  history,
  subscribeFrame,
  onStartDetection,
  onStopDetection,
  onResetCooldown,
  onUpdateSensitivity,
  onRequestNotification,
  onNavigate,
  onDismissEvent,
}) => {
  const lastEvent = history.length > 0 ? history[0] : null;
  const isAlerting = systemState === 'alert';

  const ringScale = isDetecting
    ? 1 + Math.min(0.45, (telemetry.levelPercent / 100) * 0.45)
    : 1;

  const statusConfig: Record<
    SecuritySystemState,
    { label: string; detail: string; accentClass: string; Icon: React.ElementType }
  > = {
    disarmed: {
      label: 'Disarmed',
      detail: 'Press Start Detection to activate local listening',
      accentClass: 'text-slate-300',
      Icon: Shield,
    },
    listening: {
      label: 'Armed & Listening',
      detail: 'Analyzing local microphone spectrum in real time',
      accentClass: 'text-emerald-400',
      Icon: Shield,
    },
    'buzz-building': {
      label: 'Buzz Pattern Detected',
      detail: 'Evaluating sustained duration threshold',
      accentClass: 'text-amber-400',
      Icon: Activity,
    },
    alert: {
      label: 'Possible Thief Alert',
      detail: 'Sustained buzzing detected — inspect surroundings',
      accentClass: 'text-red-400',
      Icon: ShieldAlert,
    },
    cooldown: {
      label: `Cooldown (${cooldownRemainingSec}s)`,
      detail: 'Preventing duplicate alerts during cooldown window',
      accentClass: 'text-amber-300',
      Icon: Clock,
    },
    attention: {
      label: 'Attention Required',
      detail: 'Check microphone permissions or hardware status',
      accentClass: 'text-red-400',
      Icon: AlertCircle,
    },
  };

  const activeStatus = statusConfig[systemState];
  const StatusIcon = activeStatus.Icon;

  const micLabelMap: Record<MicStatus, { label: string; detail: string; ok: boolean }> = {
    inactive: { label: 'Released', detail: 'Hardware mic is off', ok: false },
    requesting: { label: 'Requesting Access', detail: 'Awaiting browser prompt', ok: false },
    active: {
      label: 'Active · Local Only',
      detail: sampleRateHz ? `${(sampleRateHz / 1000).toFixed(1)} kHz stream` : 'Live audio stream',
      ok: true,
    },
    denied: { label: 'Permission Denied', detail: 'Enable in browser settings', ok: false },
    unavailable: { label: 'Unavailable', detail: 'No mic or HTTPS required', ok: false },
    error: { label: 'Hardware Error', detail: 'Stream interrupted', ok: false },
  };
  const micMeta = micLabelMap[micStatus];

  const notifLabelMap: Record<
    BrowserNotificationPermission,
    { label: string; detail: string; granted: boolean }
  > = {
    granted: { label: 'Enabled', detail: 'Browser push alerts active', granted: true },
    default: { label: 'Not Enabled', detail: 'Tap to allow browser alerts', granted: false },
    denied: { label: 'Blocked', detail: 'Allow in site permissions', granted: false },
    unsupported: { label: 'Unsupported', detail: 'In-app alerts only', granted: false },
  };
  const notifMeta = notifLabelMap[notificationPermission];

  const healthOk =
    micStatus !== 'denied' && micStatus !== 'unavailable' && micStatus !== 'error';

  return (
    <div className="space-y-6">
      {/* Top 4-Card System Telemetry Strip */}
      <section aria-label="System status overview" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1220] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Security Status</span>
            <StatusIcon className={`w-4 h-4 shrink-0 ${activeStatus.accentClass}`} />
          </div>
          <div className={`mt-2 font-display text-base sm:text-lg font-semibold ${activeStatus.accentClass}`}>
            {activeStatus.label}
          </div>
          <div className="mt-1 text-xs text-slate-400 truncate">{activeStatus.detail}</div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0B1220] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Microphone Status</span>
            {micMeta.ok ? (
              <Mic className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <MicOff className="w-4 h-4 shrink-0 text-slate-400" />
            )}
          </div>
          <div
            className={`mt-2 font-display text-base sm:text-lg font-semibold ${
              micMeta.ok
                ? 'text-emerald-400'
                : micStatus === 'denied' || micStatus === 'error'
                ? 'text-red-400'
                : 'text-slate-200'
            }`}
          >
            {micMeta.label}
          </div>
          <div className="mt-1 text-xs text-slate-400 truncate">{micMeta.detail}</div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0B1220] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Notifications</span>
            {notifMeta.granted ? (
              <Bell className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <BellOff className="w-4 h-4 shrink-0 text-amber-400" />
            )}
          </div>
          <div
            className={`mt-2 font-display text-base sm:text-lg font-semibold ${
              notifMeta.granted ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {notifMeta.label}
          </div>
          {notificationPermission === 'default' ? (
            <button
              type="button"
              onClick={onRequestNotification}
              className="mt-1 text-xs font-medium text-emerald-400 underline underline-offset-4 hover:text-emerald-300"
            >
              Enable push alerts
            </button>
          ) : (
            <div className="mt-1 text-xs text-slate-400 truncate">{notifMeta.detail}</div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0B1220] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>System Health</span>
            {healthOk ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            )}
          </div>
          <div
            className={`mt-2 font-display text-base sm:text-lg font-semibold ${
              healthOk ? 'text-slate-100' : 'text-red-400'
            }`}
          >
            {healthOk ? 'Nominal' : 'Check Input'}
          </div>
          <div className="mt-1 text-xs text-slate-400 truncate">
            {healthOk ? 'Local DSP engine ready' : 'Microphone input unavailable'}
          </div>
        </div>
      </section>

      {/* Error banner if microphone permission or device error occurred */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-red-500/40 bg-red-950/35 p-4 text-sm text-red-100"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Microphone Access Issue</p>
              <p className="mt-0.5 text-xs text-red-200/90 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartDetection}
            className="min-h-[44px] rounded-lg border border-red-400/40 bg-red-500/20 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500/30 whitespace-nowrap shrink-0"
          >
            Retry Microphone
          </button>
        </div>
      )}

      {/* Main 2-Column Command Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Center: Acoustic Sensor Stage */}
        <section
          aria-label="Live acoustic sensor and controls"
          className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  Acoustic Buzz Sensor
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-400">
                  Real-time local microphone monitoring · Zero audio upload or recording
                </p>
              </div>
              {isDetecting && (
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>MIC ACTIVE</span>
                </div>
              )}
            </div>

            {/* Large Animated Microphone Visualization */}
            <div className="my-7 flex flex-col items-center justify-center">
              <div className="relative flex h-44 w-44 sm:h-48 sm:w-48 items-center justify-center">
                {/* Outer reactive halo */}
                <div
                  style={{
                    transform: `scale(${ringScale})`,
                    transition: 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className={`absolute inset-2 rounded-full border ${
                    isAlerting
                      ? 'border-red-500/50 bg-red-500/10'
                      : telemetry.isBuzzCandidate
                      ? 'border-amber-400/50 bg-amber-500/10'
                      : isDetecting
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-900/40'
                  }`}
                />
                {/* Middle perimeter ring */}
                <div
                  className={`absolute inset-6 rounded-full border transition-colors duration-200 ${
                    isAlerting
                      ? 'border-red-500/70'
                      : telemetry.isBuzzCandidate
                      ? 'border-amber-400/60'
                      : isDetecting
                      ? 'border-emerald-500/50'
                      : 'border-slate-800'
                  }`}
                />
                {/* Core interactive sensor hub */}
                <button
                  type="button"
                  onClick={isDetecting ? onStopDetection : onStartDetection}
                  aria-label={isDetecting ? 'Stop Detection' : 'Start Detection'}
                  className={`relative z-10 flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border transition-all duration-200 ${
                    isAlerting
                      ? 'border-red-400 bg-red-600/25 text-red-300 shadow-[0_0_40px_rgba(239,68,68,0.35)]'
                      : isDetecting
                      ? 'border-emerald-400/80 bg-emerald-500/20 text-emerald-300 shadow-[0_0_36px_rgba(16,185,129,0.22)] hover:bg-emerald-500/30'
                      : 'border-slate-700 bg-[#101A2E] text-slate-300 hover:border-emerald-500/60 hover:text-white'
                  }`}
                >
                  {isDetecting ? (
                    <Mic className="h-9 w-9 sm:h-10 sm:w-10" />
                  ) : (
                    <MicOff className="h-9 w-9 sm:h-10 sm:w-10 text-slate-400" />
                  )}
                  <span className="mt-1.5 font-mono text-[11px] font-medium tabular-nums">
                    {isDetecting ? `${Math.round(telemetry.rmsDb)} dB` : 'STANDBY'}
                  </span>
                </button>
              </div>

              {/* Live Sustained Buzz Accumulation Meter */}
              <div className="mt-3 w-full max-w-md">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                  <span>Sustained Buzz Threshold ({settings.minBuzzDurationSec.toFixed(1)}s)</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {isDetecting
                      ? cooldownRemainingSec > 0
                        ? `Cooldown ${cooldownRemainingSec}s`
                        : `${(telemetry.sustainedMs / 1000).toFixed(1)}s · ${telemetry.progressPercent}%`
                      : '0.0s · 0%'}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
                  <div
                    style={{ width: `${isDetecting ? telemetry.progressPercent : 0}%` }}
                    className={`h-full transition-all duration-100 ${
                      telemetry.progressPercent >= 75
                        ? 'bg-red-500'
                        : telemetry.progressPercent >= 30
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Live Waveform Canvas */}
            <WaveformVisualizer
              isDetecting={isDetecting}
              isAlerting={isAlerting || telemetry.isBuzzCandidate}
              subscribeFrame={subscribeFrame}
            />
          </div>

          {/* Primary Action Controls & Quick Sensitivity */}
          <div className="mt-6 space-y-5 pt-5 border-t border-slate-800/80">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onStartDetection}
                disabled={isDetecting || micStatus === 'requesting'}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 whitespace-nowrap"
              >
                <Mic className="w-5 h-5 shrink-0" />
                <span>
                  {micStatus === 'requesting'
                    ? 'Requesting Mic...'
                    : isDetecting
                    ? 'Detection Active'
                    : 'Start Detection'}
                </span>
              </button>

              <button
                type="button"
                onClick={onStopDetection}
                disabled={!isDetecting && micStatus !== 'requesting'}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl border border-red-500/40 bg-red-600/15 px-5 py-3 text-sm font-semibold text-red-200 transition-colors hover:bg-red-600/30 hover:text-white disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900/60 disabled:text-slate-600 whitespace-nowrap"
              >
                <MicOff className="w-5 h-5 shrink-0" />
                <span>Stop Detection</span>
              </button>
            </div>

            {/* Sensitivity Slider */}
            <div className="rounded-xl border border-slate-800/80 bg-[#080E1A] p-4">
              <div className="flex items-center justify-between gap-4 mb-2.5">
                <label
                  htmlFor="dashboard-sensitivity"
                  className="flex items-center gap-2 text-sm font-medium text-slate-200"
                >
                  <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Buzz Sensitivity</span>
                </label>
                <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                  {settings.sensitivity}%
                </span>
              </div>
              <input
                id="dashboard-sensitivity"
                type="range"
                min={1}
                max={100}
                step={1}
                value={settings.sensitivity}
                onChange={(e) => onUpdateSensitivity(Number(e.target.value))}
                className="hg-slider w-full"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Low (fewer false triggers)</span>
                <span>High (detects softer buzzing)</span>
              </div>
            </div>

            {cooldownRemainingSec > 0 && isDetecting && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-950/25 px-4 py-3 text-xs text-amber-200">
                <span>
                  Cooldown active for <strong className="font-mono tabular-nums">{cooldownRemainingSec}s</strong> to prevent duplicate alerts.
                </span>
                <button
                  type="button"
                  onClick={onResetCooldown}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400/40 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-500/20 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-arm Now</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Metrics, Signal Quality & Recent Security History */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Metrics & Signal Quality */}
          <section
            aria-label="Detection metrics and signal quality"
            className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-6"
          >
            <h2 className="font-display text-lg font-semibold text-white">Detection Metrics</h2>

            <div className="mt-4 grid grid-cols-2 gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <div className="text-xs text-slate-400">Total Detections</div>
                <div className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                  {history.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Last Detection Time</div>
                <div className="mt-1 font-mono text-sm font-medium text-slate-200 tabular-nums">
                  {lastEvent
                    ? new Date(lastEvent.timestampIso).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : 'None recorded'}
                </div>
                {lastEvent && (
                  <div className="text-xs text-slate-400 tabular-nums">
                    {new Date(lastEvent.timestampIso).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Real-time Signal Quality Telemetry */}
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Signal Quality Estimate</span>
                </span>
                <span className="font-semibold text-slate-200">{telemetry.signalQuality}</span>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-800/80 bg-[#080E1A] p-3 font-mono text-xs tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-400">Peak Freq</div>
                  <div className="mt-0.5 text-slate-100">
                    {isDetecting ? `${Math.round(telemetry.dominantFreqHz)} Hz` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Buzz Score</div>
                  <div className="mt-0.5 text-slate-100">
                    {isDetecting ? `${telemetry.buzzConfidence}%` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Noise Floor</div>
                  <div className="mt-0.5 text-slate-100">
                    {isDetecting ? `${Math.round(telemetry.noiseFloorDb)} dB` : '—'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {telemetry.signalSummary} Sound classification is approximate and cannot verify
                physical intent or confirm an intrusion.
              </p>
            </div>
          </section>

          {/* Recent Security Event History */}
          <section
            aria-label="Recent security event history"
            className="flex-1 flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-white">
                  Security Event History
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300 underline underline-offset-4 whitespace-nowrap"
                >
                  View Full Log
                </button>
              </div>

              {history.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-800 bg-[#080E1A] p-5 text-center">
                  <Shield className="mx-auto h-7 w-7 text-slate-600" />
                  <p className="mt-2.5 text-sm font-medium text-slate-300">
                    No suspicious buzzing events logged
                  </p>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    Start detection and make a sustained buzzing sound near your microphone to run a
                    real detection test.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-slate-800/80">
                  {history.slice(0, 4).map((ev) => (
                    <li key={ev.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <ShieldAlert
                              className={`w-4 h-4 shrink-0 ${
                                ev.status === 'Active' ? 'text-red-400' : 'text-slate-400'
                              }`}
                            />
                            <span className="text-sm font-semibold text-white truncate">
                              {ev.title}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 font-mono tabular-nums">
                            <span>
                              {new Date(ev.timestampIso).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{ev.durationSec.toFixed(1)}s buzz</span>
                            <span aria-hidden="true">·</span>
                            <span>{ev.signalQuality}</span>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          <span
                            className={`text-xs font-medium ${
                              ev.status === 'Active' ? 'text-red-400' : 'text-slate-400'
                            }`}
                          >
                            {ev.status}
                          </span>
                          {ev.status === 'Active' && (
                            <button
                              type="button"
                              onClick={() => onDismissEvent(ev.id)}
                              className="min-h-[36px] rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                            >
                              Dismiss
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Browser suspension notice */}
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#080E1A] p-3.5 text-xs text-slate-400 leading-relaxed">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Keep this browser window active while monitoring. Operating systems may pause
                microphone access if the browser is closed or suspended in the background.
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
