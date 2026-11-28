import React from 'react';
import {
  Activity,
  AlertTriangle,
  Lock,
  Mic,
  Shield,
  Smartphone,
} from 'lucide-react';
import { ShieldLogo } from './ShieldLogo';

export const AboutView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Brand Identity Hero Card */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-[#07111D] shrink-0">
            <ShieldLogo variant="emerald" size={44} />
          </div>
          <div>
            <div className="text-xs font-semibold tracking-wider text-emerald-400">
              INTELLIGENT HOME SECURITY
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              HOMEGUARD AI
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-300">
              DESIGNED BY PARDHU
            </p>
          </div>
        </div>

        <p className="mt-5 max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
          HOMEGUARD AI turns your smartphone or computer browser into a privacy-first local
          acoustic sentry. It listens exclusively for sustained buzzing sound patterns that may
          indicate tampering, motorized tools, or suspicious mechanical activity near your home—and
          raises an immediate security warning without uploading or recording any audio.
        </p>
      </section>

      {/* How Microphone Detection Works & How to Use */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              How Acoustic Buzz Detection Works
            </h2>
          </div>

          <ol className="space-y-4 text-sm text-slate-300 leading-relaxed">
            <li>
              <strong className="text-white">01. Local Web Audio Capture:</strong> When you tap
              Start Detection, the browser opens your microphone via{' '}
              <span className="font-mono text-xs text-emerald-300">getUserMedia()</span> and routes
              live samples into a local{' '}
              <span className="font-mono text-xs text-emerald-300">AnalyserNode</span>.
            </li>
            <li>
              <strong className="text-white">02. Frequency &amp; Harmonic Analysis:</strong> Each
              frame measures energy concentrated in the 85 Hz – 2,250 Hz buzz spectrum, checking for
              harmonic ridges and spectral contrast rather than flat room noise.
            </li>
            <li>
              <strong className="text-white">03. Speech &amp; Impulse Filtering:</strong> Natural
              human speech fluctuates rapidly across syllables, and knocks/claps fade in under
              200 ms. HOMEGUARD AI measures temporal steadiness and requires a continuous buzz
              duration before triggering.
            </li>
            <li>
              <strong className="text-white">04. Cooldown Protection:</strong> After raising a
              possible thief warning, a configurable cooldown prevents alert fatigue from the same
              ongoing sound.
            </li>
          </ol>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Mic className="w-5 h-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              How to Use &amp; Test HOMEGUARD AI
            </h2>
          </div>

          <ol className="space-y-4 text-sm text-slate-300 leading-relaxed">
            <li>
              <strong className="text-white">01. Grant Permissions:</strong> Tap{' '}
              <span className="text-white">Start Detection</span> on the Monitor dashboard and allow
              microphone access. Optionally enable browser notifications in Settings.
            </li>
            <li>
              <strong className="text-white">02. Position Your Device:</strong> Place your phone
              near an entryway, window, or hallway while plugged in with the browser tab open.
            </li>
            <li>
              <strong className="text-white">03. Run a Real Acoustic Test:</strong> To verify
              detection, generate a steady buzzing sound near the microphone (such as an electric
              shaver, door buzzer, or sustained vocal hum) for at least your configured minimum
              duration (default 1.4 seconds).
            </li>
            <li>
              <strong className="text-white">04. Tune Sensitivity:</strong> Adjust the sensitivity
              slider in the dashboard or Settings if your environment is unusually noisy or quiet.
            </li>
          </ol>
        </section>
      </div>

      {/* Privacy, Epistemic Notice & Mobile Limitations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400">
            <Lock className="w-4 h-4 shrink-0" />
            <h3 className="font-display text-base font-semibold text-white">
              Strict Local Privacy
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            All audio analysis happens strictly in browser memory. HOMEGUARD AI never records audio,
            never saves voice clips, and never transmits microphone data to any server. Stopping
            detection immediately releases the microphone hardware.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h3 className="font-display text-base font-semibold text-white">
              Approximate Alerting
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Sound-only detection is approximate. Benign household motors, fans, appliances, or
            doorbells can also produce buzzing frequencies. Warnings indicate suspected activity and
            are never proof of a confirmed thief or break-in.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800/90 bg-[#0B1220] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-slate-300">
            <Smartphone className="w-4 h-4 shrink-0 text-emerald-400" />
            <h3 className="font-display text-base font-semibold text-white">
              Mobile &amp; Browser Limits
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Install HOMEGUARD AI to your home screen as a PWA for quick access. For uninterrupted
            monitoring, keep the app visible and your screen awake, as mobile OSes pause
            microphone capture when tabs are closed or backgrounded.
          </p>
        </section>
      </div>

      {/* Footer Signature */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/80 bg-[#080E1A] px-5 py-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-slate-200">HOMEGUARD AI</span>
          <span>·</span>
          <span>INTELLIGENT HOME SECURITY</span>
        </div>
        <div className="font-medium text-slate-300">DESIGNED BY PARDHU</div>
      </div>
    </div>
  );
};
