import { useCallback, useEffect, useRef, useState } from 'react';
import { BuzzDetectionEngine } from '../audio/buzzDetectionEngine';
import {
  LiveTelemetry,
  MicStatus,
  SecurityEvent,
  SecuritySettings,
  SecuritySystemState,
} from '../types/security';
import {
  dispatchSecurityPushNotification,
  playAlertSirenChime,
  triggerAlertVibration,
} from '../utils/notifications';

export interface FrameBufferSnapshot {
  timeDomain: Float32Array<ArrayBuffer>;
  frequencyBins: Uint8Array<ArrayBuffer>;
  isActive: boolean;
  isBuzzCandidate: boolean;
}

const INITIAL_TELEMETRY: LiveTelemetry = {
  levelPercent: 0,
  rmsDb: -90,
  noiseFloorDb: -60,
  dominantFreqHz: 0,
  buzzBandRatio: 0,
  harmonicScore: 0,
  steadinessScore: 0,
  buzzConfidence: 0,
  isBuzzCandidate: false,
  sustainedMs: 0,
  progressPercent: 0,
  signalQuality: 'Standby',
  signalSummary: 'Microphone released. Start detection to monitor local audio.',
};

interface UseAcousticMonitorOptions {
  settings: SecuritySettings;
  onAlertTriggered: (event: SecurityEvent) => void;
}

export function useAcousticMonitor({ settings, onAlertTriggered }: UseAcousticMonitorOptions) {
  const [isDetecting, setIsDetecting] = useState(false);
  const [micStatus, setMicStatus] = useState<MicStatus>('inactive');
  const [micPermissionState, setMicPermissionState] = useState<PermissionState | 'unknown'>('unknown');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<LiveTelemetry>(INITIAL_TELEMETRY);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState(0);
  const [sampleRateHz, setSampleRateHz] = useState<number | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onAlertRef = useRef(onAlertTriggered);
  onAlertRef.current = onAlertTriggered;

  const engineRef = useRef(new BuzzDetectionEngine());
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const cooldownUntilRef = useRef<number>(0);
  const suppressUntilRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);

  const timeDomainBufRef = useRef<Float32Array<ArrayBuffer> | null>(null);
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const frameListenersRef = useRef<Set<(snap: FrameBufferSnapshot) => void>>(new Set());

  const subscribeFrame = useCallback((listener: (snap: FrameBufferSnapshot) => void) => {
    frameListenersRef.current.add(listener);
    return () => {
      frameListenersRef.current.delete(listener);
    };
  }, []);

  // Inspect browser microphone permission state if Permissions API supports it
  const refreshMicPermission = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      setMicPermissionState('unknown');
      return;
    }
    try {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      setMicPermissionState(status.state);
      if (status.state === 'denied') {
        setMicStatus((prev) => (prev === 'inactive' ? 'denied' : prev));
      }
      status.onchange = () => {
        setMicPermissionState(status.state);
      };
    } catch {
      setMicPermissionState('unknown');
    }
  }, []);

  useEffect(() => {
    refreshMicPermission();
  }, [refreshMicPermission]);

  const releaseHardware = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      sourceRef.current = null;
    }

    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      analyserRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop error
        }
      });
      streamRef.current = null;
    }

    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      if (ctx.state !== 'closed') {
        ctx.close().catch(() => {});
      }
    }

    engineRef.current.reset();
    setSampleRateHz(null);

    // Notify canvas listeners that monitoring stopped
    frameListenersRef.current.forEach((cb) => {
      cb({
        timeDomain: new Float32Array(new ArrayBuffer(256 * 4)),
        frequencyBins: new Uint8Array(new ArrayBuffer(128)),
        isActive: false,
        isBuzzCandidate: false,
      });
    });
  }, []);

  const stopDetection = useCallback(() => {
    releaseHardware();
    setIsDetecting(false);
    setMicStatus('inactive');
    setErrorMessage(null);
    setTelemetry(INITIAL_TELEMETRY);
    setCooldownRemainingSec(0);
    cooldownUntilRef.current = 0;
  }, [releaseHardware]);

  const resetCooldown = useCallback(() => {
    cooldownUntilRef.current = 0;
    setCooldownRemainingSec(0);
    engineRef.current.resetAccumulation();
  }, []);

  const startDetection = useCallback(async () => {
    if (isDetecting) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setMicStatus('unavailable');
      setErrorMessage(
        'Microphone capture requires a modern browser over HTTPS or localhost. MediaDevices API is unavailable in this environment.'
      );
      return;
    }

    setErrorMessage(null);
    setMicStatus('requesting');

    let stream: MediaStream;
    try {
      // Request raw unprocessed mic audio so browser noise suppression doesn't strip buzzing harmonics
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          video: false,
        });
      } catch {
        // Fallback for browsers/devices rejecting constraint flags
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
    } catch (err) {
      const error = err as DOMException;
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setMicStatus('denied');
        setMicPermissionState('denied');
        setErrorMessage(
          'Microphone permission was denied. Please allow microphone access in your browser site settings to monitor for buzzing activity.'
        );
      } else if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
        setMicStatus('unavailable');
        setErrorMessage('No active microphone hardware was detected on this device.');
      } else if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
        setMicStatus('error');
        setErrorMessage(
          'Microphone is currently in use by another application or could not be opened.'
        );
      } else {
        setMicStatus('error');
        setErrorMessage(error?.message || 'Unable to access microphone.');
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        setMicStatus('unavailable');
        setErrorMessage('Web Audio API is not supported in this browser.');
        return;
      }

      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.35;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      sourceRef.current = source;

      timeDomainBufRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      freqBufRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      // Handle unexpected hardware unplug / OS mute revocation
      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          releaseHardware();
          setIsDetecting(false);
          setMicStatus('error');
          setErrorMessage('Microphone stream ended unexpectedly. Re-arm monitoring to continue.');
          setTelemetry(INITIAL_TELEMETRY);
        };
      });

      engineRef.current.reset();
      cooldownUntilRef.current = 0;
      suppressUntilRef.current = 0;
      setMicPermissionState('granted');
      setSampleRateHz(audioCtx.sampleRate);
      setMicStatus('active');
      setIsDetecting(true);

      const loop = (nowMs: number) => {
        const activeAnalyser = analyserRef.current;
        const activeCtx = audioCtxRef.current;
        const tBuf = timeDomainBufRef.current;
        const fBuf = freqBufRef.current;

        if (!activeAnalyser || !activeCtx || !tBuf || !fBuf) {
          return;
        }

        if (activeCtx.state === 'suspended') {
          activeCtx.resume().catch(() => {});
        }

        activeAnalyser.getFloatTimeDomainData(tBuf);
        activeAnalyser.getByteFrequencyData(fBuf);

        const wallNow = Date.now();
        const inCooldown = wallNow < cooldownUntilRef.current;
        const inSelfToneSuppress = wallNow < suppressUntilRef.current;
        const cfg = settingsRef.current;

        const result = engineRef.current.analyze(
          tBuf,
          fBuf,
          activeCtx.sampleRate,
          activeAnalyser.fftSize,
          cfg.sensitivity,
          cfg.minBuzzDurationSec,
          nowMs,
          inCooldown || inSelfToneSuppress
        );

        // Emit frame buffers to canvas waveform/spectrum subscribers at native FPS
        frameListenersRef.current.forEach((cb) => {
          cb({
            timeDomain: tBuf,
            frequencyBins: fBuf,
            isActive: true,
            isBuzzCandidate: result.telemetry.isBuzzCandidate,
          });
        });

        if (result.triggered) {
          cooldownUntilRef.current = wallNow + cfg.cooldownSec * 1000;
          setCooldownRemainingSec(cfg.cooldownSec);

          const newEvent: SecurityEvent = {
            id: `evt_${wallNow}_${Math.random().toString(36).slice(2, 7)}`,
            title: 'Possible Thief Alert',
            timestampIso: new Date(wallNow).toISOString(),
            durationSec: result.triggerDurationSec,
            dominantFreqHz: Math.round(result.telemetry.dominantFreqHz),
            confidencePercent: result.telemetry.buzzConfidence,
            signalQuality: result.telemetry.signalQuality,
            status: 'Active',
          };

          onAlertRef.current(newEvent);
          dispatchSecurityPushNotification().catch(() => {});
          if (cfg.vibrationEnabled) {
            triggerAlertVibration();
          }
          if (cfg.soundAlertEnabled) {
            // Suppress mic detection for 1.1s so local chime cannot re-trigger mic
            suppressUntilRef.current = Date.now() + 1100;
            playAlertSirenChime();
          }
        }

        // Throttle React UI telemetry state updates to ~12Hz for smooth efficiency
        if (nowMs - lastUiSyncRef.current >= 80) {
          lastUiSyncRef.current = nowMs;
          setTelemetry(result.telemetry);
          if (cooldownUntilRef.current > wallNow) {
            setCooldownRemainingSec(Math.ceil((cooldownUntilRef.current - wallNow) / 1000));
          } else {
            setCooldownRemainingSec(0);
          }
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      releaseHardware();
      setIsDetecting(false);
      setMicStatus('error');
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to initialize local audio engine.'
      );
    }
  }, [isDetecting, releaseHardware]);

  // Resume AudioContext if tab returns to foreground while armed
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Ensure hardware microphone is released when component unmounts
  useEffect(() => {
    return () => {
      releaseHardware();
    };
  }, [releaseHardware]);

  const computeSystemState = (hasActiveAlert: boolean): SecuritySystemState => {
    if (hasActiveAlert) return 'alert';
    if (micStatus === 'denied' || micStatus === 'unavailable' || micStatus === 'error') {
      return 'attention';
    }
    if (!isDetecting) return 'disarmed';
    if (cooldownRemainingSec > 0) return 'cooldown';
    if (telemetry.progressPercent > 5) return 'buzz-building';
    return 'listening';
  };

  return {
    isDetecting,
    micStatus,
    micPermissionState,
    errorMessage,
    telemetry,
    cooldownRemainingSec,
    sampleRateHz,
    startDetection,
    stopDetection,
    resetCooldown,
    refreshMicPermission,
    subscribeFrame,
    computeSystemState,
  };
}
