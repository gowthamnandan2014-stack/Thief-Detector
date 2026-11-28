import React from 'react';
import { AlertTriangle, CheckCircle2, Radio, ShieldAlert, X } from 'lucide-react';
import { SecurityEvent } from '../types/security';

interface ThiefAlertOverlayProps {
  alertEvent: SecurityEvent | null;
  onDismiss: (eventId: string) => void;
}

export const ThiefAlertOverlay: React.FC<ThiefAlertOverlayProps> = ({
  alertEvent,
  onDismiss,
}) => {
  if (!alertEvent) return null;

  const detectedTime = new Date(alertEvent.timestampIso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="thief-alert-heading"
      aria-describedby="thief-alert-subcopy"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-red-500/70 bg-[#12070A] shadow-[0_0_80px_rgba(220,38,38,0.45)]">
        {/* Top warning bar */}
        <div className="flex items-center justify-between gap-4 border-b border-red-500/30 bg-red-950/60 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-red-200">
            <Radio className="w-4 h-4 text-red-400 animate-pulse shrink-0" />
            <span>HOMEGUARD AI · ACOUSTIC SECURITY ALERT</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(alertEvent.id)}
            aria-label="Dismiss alert"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-red-200 hover:bg-red-900/50 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="animate-alert-beacon mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/60 bg-red-600/20 text-red-400 shadow-[0_0_32px_rgba(239,68,68,0.35)]">
              <ShieldAlert className="h-11 w-11" />
            </div>

            <h2
              id="thief-alert-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance"
            >
              🚨 POSSIBLE THIEF DETECTED!
            </h2>

            <p className="mt-3 font-display text-base sm:text-lg font-semibold tracking-wide text-red-300">
              SUSPICIOUS ACTIVITY DETECTED NEAR YOUR HOME!
            </p>

            <p id="thief-alert-subcopy" className="mt-2 text-sm sm:text-base text-slate-200">
              Please check your surroundings immediately.
            </p>
          </div>

          {/* Sound detection indicator & timestamp */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-red-500/25 bg-[#1B0B10] p-4 text-left">
            <div>
              <div className="text-xs text-red-300/75">Timestamp</div>
              <div className="mt-1 font-mono text-xs font-medium text-white tabular-nums">
                {detectedTime}
              </div>
            </div>
            <div>
              <div className="text-xs text-red-300/75">Buzz Duration</div>
              <div className="mt-1 font-mono text-xs font-medium text-white tabular-nums">
                {alertEvent.durationSec.toFixed(2)}s sustained
              </div>
            </div>
            <div>
              <div className="text-xs text-red-300/75">Peak Frequency</div>
              <div className="mt-1 font-mono text-xs font-medium text-white tabular-nums">
                {alertEvent.dominantFreqHz} Hz
              </div>
            </div>
            <div>
              <div className="text-xs text-red-300/75">Signal Estimate</div>
              <div className="mt-1 font-mono text-xs font-medium text-white tabular-nums">
                {alertEvent.confidencePercent}% · {alertEvent.signalQuality}
              </div>
            </div>
          </div>

          {/* Epistemic distinction: suspected activity vs confirmed intrusion */}
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-950/30 p-3.5 text-xs leading-relaxed text-red-100/90">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong className="font-semibold text-white">Suspected Activity Notice:</strong> This
              warning was triggered by a sustained buzzing sound pattern analyzed locally on your
              microphone. Acoustic detection is approximate and is{' '}
              <strong className="font-semibold text-white">not proof</strong> of a confirmed
              intruder or break-in.
            </p>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              Saved to local security timeline · No audio recorded
            </div>
            <button
              type="button"
              onClick={() => onDismiss(alertEvent.id)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-950/50 transition-colors hover:bg-red-500 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Dismiss Alert</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
