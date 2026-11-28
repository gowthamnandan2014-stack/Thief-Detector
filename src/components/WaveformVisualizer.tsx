import React, { useEffect, useRef } from 'react';
import { FrameBufferSnapshot } from '../hooks/useAcousticMonitor';

interface WaveformVisualizerProps {
  isDetecting: boolean;
  isAlerting: boolean;
  subscribeFrame: (cb: (snap: FrameBufferSnapshot) => void) => () => void;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  isDetecting,
  isAlerting,
  subscribeFrame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestSnapRef = useRef<FrameBufferSnapshot | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeFrame((snap) => {
      latestSnapRef.current = snap;
    });
    return unsubscribe;
  }, [subscribeFrame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle calibration grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = Math.max(1, dpr);
      const midY = h * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.moveTo(0, h * 0.25);
      ctx.lineTo(w, h * 0.25);
      ctx.moveTo(0, h * 0.75);
      ctx.lineTo(w, h * 0.75);
      ctx.stroke();

      const snap = latestSnapRef.current;
      const active = isDetecting && snap?.isActive;

      if (!active || !snap) {
        // Standby flat line
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(w, midY);
        ctx.stroke();
        return;
      }

      // 1. Background spectrum bars (low-mid buzz band focus: bins 2..110)
      const fBins = snap.frequencyBins;
      const barCount = 48;
      const usableBins = Math.min(fBins.length, 110);
      const barGap = 2 * dpr;
      const barWidth = Math.max(2 * dpr, (w - barGap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        const binIdx = Math.min(usableBins - 1, Math.floor((i / barCount) * usableBins) + 1);
        const mag = fBins[binIdx] / 255;
        const barH = mag * h * 0.42;
        const x = i * (barWidth + barGap);
        ctx.fillStyle =
          isAlerting || snap.isBuzzCandidate
            ? `rgba(239, 68, 68, ${0.14 + mag * 0.35})`
            : `rgba(16, 185, 129, ${0.1 + mag * 0.26})`;
        ctx.fillRect(x, h - barH, barWidth, barH);
      }

      // 2. Real-time time-domain waveform
      const samples = snap.timeDomain;
      const step = Math.max(1, Math.floor(samples.length / 240));
      const strokeColor = isAlerting
        ? '#EF4444'
        : snap.isBuzzCandidate
        ? '#F59E0B'
        : '#10B981';

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.2 * dpr;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      let x = 0;
      const sliceWidth = w / Math.ceil(samples.length / step);
      for (let i = 0; i < samples.length; i += step) {
        const v = samples[i];
        // Gentle visual gain so conversational / buzz levels read crisply
        const clamped = Math.max(-1, Math.min(1, v * 2.2));
        const y = midY + clamped * (h * 0.4);
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        x += sliceWidth;
      }
      ctx.stroke();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isDetecting, isAlerting]);

  return (
    <div className="relative h-36 sm:h-44 w-full overflow-hidden rounded-xl border border-slate-800/90 bg-[#050911]">
      <canvas
        ref={canvasRef}
        aria-label="Live microphone audio waveform"
        className="block h-full w-full"
      />
      <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2 text-[11px] font-mono text-slate-400">
        <span>{isDetecting ? 'LIVE WAVEFORM · 85 Hz – 2.2 kHz BUZZ BAND' : 'WAVEFORM STANDBY · MIC RELEASED'}</span>
      </div>
    </div>
  );
};
