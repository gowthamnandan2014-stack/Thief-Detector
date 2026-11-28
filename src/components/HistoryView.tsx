import React, { useState } from 'react';
import { CheckCircle2, Download, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { AlertStatus, NavTab, SecurityEvent } from '../types/security';
import { exportHistoryToCsv } from '../utils/storage';

interface HistoryViewProps {
  history: SecurityEvent[];
  onClearHistory: () => void;
  onDismissEvent: (id: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onClearHistory,
  onDismissEvent,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | AlertStatus>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredEvents = history.filter((ev) => {
    if (filter === 'all') return true;
    return ev.status === filter;
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 sm:p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white tracking-tight">
            Security Event History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Timeline of sustained buzzing alerts detected locally. Microphone audio is never
            recorded or stored.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportHistoryToCsv(filteredEvents)}
            disabled={filteredEvents.length === 0}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-600 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Export CSV</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={history.length === 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-red-500/50 hover:text-red-300 disabled:cursor-not-allowed disabled:border-slate-800 disabled:text-slate-600 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Clear History</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="min-h-[44px] rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500 whitespace-nowrap"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0B1220] p-1">
          {(['all', 'Active', 'Dismissed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'all' ? `All Events (${history.length})` : tab}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-400 font-mono tabular-nums">
          Showing {filteredEvents.length} of {history.length} local events
        </div>
      </div>

      {/* Timeline List */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0B1220] p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-slate-600" />
          <h2 className="mt-3 font-display text-lg font-semibold text-white">
            {history.length === 0 ? 'No detection events yet' : 'No matching events'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400 leading-relaxed">
            {history.length === 0
              ? 'HOMEGUARD AI only logs real acoustic buzzing detections. Start detection on the Monitor screen to test your microphone.'
              : 'Change the status filter above to view other recorded alerts.'}
          </p>
          {history.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('monitor')}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              Go to Monitor
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800/90 bg-[#0B1220] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#080E1A] text-xs font-medium text-slate-400">
                  <th className="py-3.5 px-5">Alert Event</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4 text-right">Buzz Duration</th>
                  <th className="py-3.5 px-4 text-right">Peak Freq</th>
                  <th className="py-3.5 px-4">Detection Quality</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredEvents.map((ev) => {
                  const dt = new Date(ev.timestampIso);
                  return (
                    <tr key={ev.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2.5">
                          <ShieldAlert
                            className={`w-4 h-4 shrink-0 ${
                              ev.status === 'Active' ? 'text-red-400' : 'text-slate-400'
                            }`}
                          />
                          <div>
                            <div className="font-semibold text-white">{ev.title}</div>
                            <div className="text-xs text-slate-400">
                              Suspected buzzing activity (not confirmed intrusion)
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {dt.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}{' '}
                        ·{' '}
                        {dt.toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                        {ev.durationSec.toFixed(2)} s
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                        {ev.dominantFreqHz} Hz
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-300 whitespace-nowrap">
                        <span className="font-medium text-white">{ev.signalQuality}</span>
                        <span className="text-slate-400 font-mono tabular-nums">
                          {' '}
                          · {ev.confidencePercent}%
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold whitespace-nowrap">
                        {ev.status === 'Active' ? (
                          <span className="text-red-400">Active Alert</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Dismissed</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {ev.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => onDismissEvent(ev.id)}
                            className="min-h-[36px] rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                          >
                            Dismiss
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
