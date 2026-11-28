import React, { useState } from 'react';
import {
  Bell,
  Clock,
  Mic,
  RotateCcw,
  Sliders,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { MicStatus, SecuritySettings } from '../types/security';
import {
  BrowserNotificationPermission,
  dispatchSecurityPushNotification,
} from '../utils/notifications';
import { DEFAULT_SETTINGS } from '../utils/storage';

interface SettingsViewProps {
  settings: SecuritySettings;
  micStatus: MicStatus;
  micPermissionState: PermissionState | 'unknown';
  isDetecting: boolean;
  notificationPermission: BrowserNotificationPermission;
  onUpdateSettings: (patch: Partial<SecuritySettings>) => void;
  onResetSettings: () => void;
  onStartDetection: () => void;
  onStopDetection: () => void;
  onRequestNotification: () => Promise<BrowserNotificationPermission>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  micStatus,
  micPermissionState,
  isDetecting,
  notificationPermission,
  onUpdateSettings,
  onResetSettings,
  onStartDetection,
  onStopDetection,
  onRequestNotification,
}) => {
  const [testNoticeSent, setTestNoticeSent] = useState<string | null>(null);
  const vibrationSupported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const handleTestNotification = async () => {
    setTestNoticeSent(null);
    let perm = notificationPermission;
    if (perm === 'default') {
      perm = await onRequestNotification();
    }
    if (perm !== 'granted') {
      setTestNoticeSent('Notification permission is not granted in this browser.');
      return;
    }
    const ok = await dispatchSecurityPushNotification();
    setTestNoticeSent(
      ok
        ? 'Sample browser push notification delivered (not logged to detection history).'
        : 'Browser blocked or suppressed notification delivery.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white tracking-tight">
            Detection &amp; Alert Settings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Calibrate acoustic thresholds, microphone access, and alert delivery preferences.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetSettings}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Defaults</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Acoustic Engine Tuning */}
        <section className="space-y-6 rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              Buzz Detection Engine
            </h2>
          </div>

          {/* Sensitivity */}
          <div className="space-y-2.5 border-b border-slate-800/80 pb-5">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="setting-sensitivity" className="text-sm font-medium text-slate-200">
                Buzz Detection Sensitivity
              </label>
              <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {settings.sensitivity}%
              </span>
            </div>
            <input
              id="setting-sensitivity"
              type="range"
              min={1}
              max={100}
              step={1}
              value={settings.sensitivity}
              onChange={(e) => onUpdateSettings({ sensitivity: Number(e.target.value) })}
              className="hg-slider w-full"
            />
            <p className="text-xs text-slate-400 leading-relaxed">
              Controls how easily buzzing tones trigger above the ambient noise floor. Default:{' '}
              {DEFAULT_SETTINGS.sensitivity}%.
            </p>
          </div>

          {/* Minimum Buzz Duration */}
          <div className="space-y-2.5 border-b border-slate-800/80 pb-5">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="setting-duration" className="text-sm font-medium text-slate-200">
                Minimum Buzz Duration
              </label>
              <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {settings.minBuzzDurationSec.toFixed(1)} s
              </span>
            </div>
            <input
              id="setting-duration"
              type="range"
              min={0.5}
              max={5.0}
              step={0.1}
              value={settings.minBuzzDurationSec}
              onChange={(e) =>
                onUpdateSettings({ minBuzzDurationSec: Number(e.target.value) })
              }
              className="hg-slider w-full"
            />
            <p className="text-xs text-slate-400 leading-relaxed">
              Requires continuous buzzing for this duration before alarming, filtering out claps,
              knocks, and brief speech bursts.
            </p>
          </div>

          {/* Alert Cooldown */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-4">
              <label
                htmlFor="setting-cooldown"
                className="flex items-center gap-2 text-sm font-medium text-slate-200"
              >
                <Clock className="w-4 h-4 text-slate-400" />
                <span>Alert Cooldown</span>
              </label>
              <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {settings.cooldownSec} s
              </span>
            </div>
            <input
              id="setting-cooldown"
              type="range"
              min={5}
              max={60}
              step={5}
              value={settings.cooldownSec}
              onChange={(e) => onUpdateSettings({ cooldownSec: Number(e.target.value) })}
              className="hg-slider w-full"
            />
            <p className="text-xs text-slate-400 leading-relaxed">
              Minimum wait period between consecutive warnings to prevent duplicate notifications.
            </p>
          </div>
        </section>

        {/* Permissions & Device Feedback */}
        <section className="space-y-6 rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              Permissions &amp; Alerts
            </h2>
          </div>

          {/* Microphone Permission */}
          <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-sm font-semibold text-white">Microphone Permission</span>
              </div>
              <span className="font-mono text-xs text-slate-300 capitalize">
                {micStatus === 'active'
                  ? 'Active'
                  : micPermissionState !== 'unknown'
                  ? micPermissionState
                  : micStatus}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Explicit permission is required before listening starts. Pressing Stop Detection
              immediately releases the microphone hardware.
            </p>
            <div className="flex flex-wrap gap-2">
              {isDetecting ? (
                <button
                  type="button"
                  onClick={onStopDetection}
                  className="min-h-[44px] rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                >
                  Stop &amp; Release Microphone
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartDetection}
                  className="min-h-[44px] rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Grant &amp; Start Monitoring
                </button>
              )}
            </div>
          </div>

          {/* Browser Notification Permission */}
          <div className="rounded-xl border border-slate-800 bg-[#080E1A] p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-sm font-semibold text-white">
                  Browser Push Notifications
                </span>
              </div>
              <span className="font-mono text-xs text-slate-300 capitalize">
                {notificationPermission}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Allows HOMEGUARD AI to raise a system notification when sustained buzzing triggers an
              alert.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRequestNotification}
                disabled={notificationPermission === 'granted' || notificationPermission === 'unsupported'}
                className="min-h-[44px] rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500"
              >
                {notificationPermission === 'granted'
                  ? 'Permission Granted'
                  : 'Enable Notifications'}
              </button>
              <button
                type="button"
                onClick={handleTestNotification}
                disabled={notificationPermission === 'unsupported'}
                className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-600"
              >
                Verify Notification Delivery
              </button>
            </div>
            {testNoticeSent && (
              <p className="text-xs text-emerald-300">{testNoticeSent}</p>
            )}
          </div>

          {/* Vibration & Sound Alert Toggles */}
          <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#080E1A]">
            <label className="flex min-h-[60px] cursor-pointer items-center justify-between gap-4 p-4">
              <div className="flex items-start gap-3">
                <Smartphone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-white">Device Vibration</div>
                  <div className="text-xs text-slate-400">
                    {vibrationSupported
                      ? 'Vibrate phone on possible thief alert'
                      : 'Vibration API not supported on this browser'}
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.vibrationEnabled}
                onChange={(e) => onUpdateSettings({ vibrationEnabled: e.target.checked })}
                className="h-5 w-5 accent-emerald-500 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex min-h-[60px] cursor-pointer items-center justify-between gap-4 p-4">
              <div className="flex items-start gap-3">
                <Volume2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-white">Audible Security Chime</div>
                  <div className="text-xs text-slate-400">
                    Play a short warning tone locally when buzzing triggers an alert
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.soundAlertEnabled}
                onChange={(e) => onUpdateSettings({ soundAlertEnabled: e.target.checked })}
                className="h-5 w-5 accent-emerald-500 cursor-pointer shrink-0"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};
