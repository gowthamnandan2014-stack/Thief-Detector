export type NavTab = 'monitor' | 'history' | 'settings' | 'about';

export type MicStatus =
  | 'inactive'
  | 'requesting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'error';

export type SecuritySystemState =
  | 'disarmed'
  | 'listening'
  | 'buzz-building'
  | 'alert'
  | 'cooldown'
  | 'attention';

export type SignalQualityLevel = 'Optimal' | 'Moderate' | 'Low Signal' | 'Noisy' | 'Standby';

export interface SecuritySettings {
  sensitivity: number; // 1 - 100
  minBuzzDurationSec: number; // 0.5 - 5.0
  cooldownSec: number; // 5 - 60
  vibrationEnabled: boolean;
  soundAlertEnabled: boolean;
}

export type AlertStatus = 'Active' | 'Dismissed';

export interface SecurityEvent {
  id: string;
  title: string;
  timestampIso: string;
  durationSec: number;
  dominantFreqHz: number;
  confidencePercent: number;
  signalQuality: SignalQualityLevel;
  status: AlertStatus;
}

export interface LiveTelemetry {
  levelPercent: number;
  rmsDb: number;
  noiseFloorDb: number;
  dominantFreqHz: number;
  buzzBandRatio: number;
  harmonicScore: number;
  steadinessScore: number;
  buzzConfidence: number;
  isBuzzCandidate: boolean;
  sustainedMs: number;
  progressPercent: number;
  signalQuality: SignalQualityLevel;
  signalSummary: string;
}
