import { SecurityEvent, SecuritySettings } from '../types/security';

const SETTINGS_KEY = 'homeguard_ai_settings_v1';
const HISTORY_KEY = 'homeguard_ai_history_v1';

export const DEFAULT_SETTINGS: SecuritySettings = {
  sensitivity: 68,
  minBuzzDurationSec: 1.4,
  cooldownSec: 15,
  vibrationEnabled: true,
  soundAlertEnabled: true,
};

export function loadSettings(): SecuritySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SecuritySettings>;
    return {
      sensitivity: clampNumber(parsed.sensitivity, 1, 100, DEFAULT_SETTINGS.sensitivity),
      minBuzzDurationSec: clampNumber(
        parsed.minBuzzDurationSec,
        0.5,
        5.0,
        DEFAULT_SETTINGS.minBuzzDurationSec
      ),
      cooldownSec: clampNumber(parsed.cooldownSec, 5, 60, DEFAULT_SETTINGS.cooldownSec),
      vibrationEnabled:
        typeof parsed.vibrationEnabled === 'boolean'
          ? parsed.vibrationEnabled
          : DEFAULT_SETTINGS.vibrationEnabled,
      soundAlertEnabled:
        typeof parsed.soundAlertEnabled === 'boolean'
          ? parsed.soundAlertEnabled
          : DEFAULT_SETTINGS.soundAlertEnabled,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: SecuritySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadHistory(): SecurityEvent[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SecurityEvent =>
        Boolean(item && typeof item.id === 'string' && typeof item.timestampIso === 'string')
    );
  } catch {
    return [];
  }
}

export function saveHistory(events: SecurityEvent[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(events.slice(0, 200)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportHistoryToCsv(events: SecurityEvent[]): void {
  const headers = [
    'Event ID',
    'Alert Type',
    'Date',
    'Time',
    'Buzz Duration (s)',
    'Dominant Frequency (Hz)',
    'Confidence (%)',
    'Detection Quality',
    'Alert Status',
  ];

  const escapeCell = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = events.map((ev) => {
    const dt = new Date(ev.timestampIso);
    const dateStr = dt.toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const timeStr = dt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    return [
      ev.id,
      ev.title,
      dateStr,
      timeStr,
      ev.durationSec.toFixed(2),
      Math.round(ev.dominantFreqHz),
      Math.round(ev.confidencePercent),
      ev.signalQuality,
      ev.status,
    ]
      .map(escapeCell)
      .join(',');
  });

  const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `homeguard-ai-security-history-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
