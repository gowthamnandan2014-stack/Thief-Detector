import { LiveTelemetry, SignalQualityLevel } from '../types/security';

export interface BuzzAnalysisResult {
  telemetry: LiveTelemetry;
  triggered: boolean;
  triggerDurationSec: number;
}

/**
 * Local real-time acoustic buzz analyzer using Web Audio API AnalyserNode buffers.
 * Distinguishes sustained buzzing/mechanical hums (90 Hz - 2,200 Hz with steady
 * harmonic energy) from brief transients (claps/knocks) and fluctuating speech.
 */
export class BuzzDetectionEngine {
  private noiseFloorRms = 0.004;
  private sustainedMs = 0;
  private dropoutGraceMs = 0;
  private lastTimestampMs = 0;
  private rmsHistory: number[] = [];
  private smoothedConfidence = 0;

  public reset(): void {
    this.noiseFloorRms = 0.004;
    this.sustainedMs = 0;
    this.dropoutGraceMs = 0;
    this.lastTimestampMs = 0;
    this.rmsHistory = [];
    this.smoothedConfidence = 0;
  }

  public resetAccumulation(): void {
    this.sustainedMs = 0;
    this.dropoutGraceMs = 0;
    this.rmsHistory = [];
    this.smoothedConfidence = 0;
  }

  public analyze(
    timeDomain: Float32Array<ArrayBuffer>,
    frequencyBins: Uint8Array<ArrayBuffer>,
    sampleRate: number,
    fftSize: number,
    sensitivity: number,
    minBuzzDurationSec: number,
    nowMs: number,
    suppressDetection: boolean
  ): BuzzAnalysisResult {
    const dtMs =
      this.lastTimestampMs > 0 ? Math.min(100, Math.max(4, nowMs - this.lastTimestampMs)) : 16.7;
    this.lastTimestampMs = nowMs;

    // 1. Compute time-domain RMS amplitude
    let sumSq = 0;
    for (let i = 0; i < timeDomain.length; i++) {
      const s = timeDomain[i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / timeDomain.length);
    const safeRms = Math.max(rms, 1e-6);
    const rmsDb = Math.max(-90, 20 * Math.log10(safeRms));
    const levelPercent = Math.min(100, Math.max(0, ((rmsDb + 68) / 60) * 100));

    // Track recent RMS envelope for temporal steadiness check (speech vs steady buzz)
    this.rmsHistory.push(rms);
    if (this.rmsHistory.length > 18) {
      this.rmsHistory.shift();
    }

    let histMean = 0;
    for (let i = 0; i < this.rmsHistory.length; i++) {
      histMean += this.rmsHistory[i];
    }
    histMean /= Math.max(1, this.rmsHistory.length);

    let histVar = 0;
    for (let i = 0; i < this.rmsHistory.length; i++) {
      const diff = this.rmsHistory[i] - histMean;
      histVar += diff * diff;
    }
    const histStd = Math.sqrt(histVar / Math.max(1, this.rmsHistory.length));
    const coeffVariation = histMean > 0.001 ? histStd / histMean : 1;

    // Steadiness score: 1.0 is perfectly steady buzz, < 0.45 is choppy speech/transients
    const steadinessScore = Math.max(0, Math.min(1, 1 - coeffVariation * 1.15));

    // 2. Frequency-domain analysis
    const binHz = sampleRate / fftSize;
    const minBuzzBin = Math.max(1, Math.floor(85 / binHz));
    const maxBuzzBin = Math.min(frequencyBins.length - 1, Math.ceil(2250 / binHz));
    const maxSpeechHiBin = Math.min(frequencyBins.length - 1, Math.ceil(7500 / binHz));

    let buzzBandSum = 0;
    let totalBandSum = 0;
    let peakMag = 0;
    let peakBin = minBuzzBin;
    const buzzValues: number[] = [];

    for (let b = minBuzzBin; b <= maxSpeechHiBin; b++) {
      const mag = frequencyBins[b];
      totalBandSum += mag;
      if (b <= maxBuzzBin) {
        buzzBandSum += mag;
        buzzValues.push(mag);
        if (mag > peakMag) {
          peakMag = mag;
          peakBin = b;
        }
      }
    }

    const dominantFreqHz = peakBin * binHz;
    const buzzBandRatio = totalBandSum > 40 ? buzzBandSum / totalBandSum : 0;

    // Spectral crest & harmonic concentration inside buzz band
    const sortedBuzz = [...buzzValues].sort((a, b) => a - b);
    const medianMag = sortedBuzz.length > 0 ? sortedBuzz[Math.floor(sortedBuzz.length * 0.5)] : 0;
    const meanBuzzMag = buzzValues.length > 0 ? buzzBandSum / buzzValues.length : 0;

    // Harmonic comb check: look at 2x and 3x multiples of dominant frequency
    const h2Bin = Math.round(peakBin * 2);
    const h3Bin = Math.round(peakBin * 3);
    const h2Mag = h2Bin < frequencyBins.length ? frequencyBins[h2Bin] : 0;
    const h3Mag = h3Bin < frequencyBins.length ? frequencyBins[h3Bin] : 0;
    const hasHarmonics = peakMag > 35 && (h2Mag > medianMag * 1.35 || h3Mag > medianMag * 1.3);

    const crestRatio = meanBuzzMag > 2 ? peakMag / meanBuzzMag : 1;
    const peakAboveMedian = medianMag > 1 ? peakMag / medianMag : peakMag / 4;

    // Buzz tones and mechanical vibrations show strong crest/harmonics vs flat room hiss
    const spectralContrastScore = Math.max(
      0,
      Math.min(1, (crestRatio - 1.35) / 3.8 + (peakAboveMedian > 2.2 ? 0.25 : 0) + (hasHarmonics ? 0.2 : 0))
    );

    // 3. Sensitivity-calibrated thresholds
    // Higher sensitivity lowers required RMS threshold and SNR margin
    const sensNorm = sensitivity / 100; // 0.01 .. 1.0
    const minAbsRms = 0.022 - sensNorm * 0.0175; // ~0.0045 at 100%, ~0.0218 at 1%
    const requiredSnr = 3.2 - sensNorm * 1.75; // ~1.45x at 100%, ~3.18x at 1%
    const dynamicThreshold = Math.max(minAbsRms, this.noiseFloorRms * requiredSnr);

    const isAboveThreshold = rms >= dynamicThreshold;

    // Composite buzz likelihood score (0..1)
    const energyGate = isAboveThreshold ? Math.min(1, rms / Math.max(0.001, dynamicThreshold * 1.35)) : 0;
    const bandScore = Math.max(0, Math.min(1, (buzzBandRatio - 0.32) / 0.45));
    const rawConfidence =
      energyGate * (0.42 * bandScore + 0.33 * spectralContrastScore + 0.25 * steadinessScore);

    this.smoothedConfidence = this.smoothedConfidence * 0.65 + rawConfidence * 0.35;
    const buzzConfidence = Math.round(Math.min(100, Math.max(0, this.smoothedConfidence * 100)));

    // Candidate check: energy above threshold + buzz band dominance + spectral or steady signature
    const minConfidenceGate = Math.round(52 - sensNorm * 22); // 30% at max sens, 52% at low sens
    const isBuzzCandidate =
      !suppressDetection &&
      isAboveThreshold &&
      buzzBandRatio >= 0.44 - sensNorm * 0.1 &&
      (spectralContrastScore >= 0.24 || steadinessScore >= 0.55) &&
      buzzConfidence >= minConfidenceGate;

    // Update adaptive ambient noise floor only during non-buzzing background frames
    if (!isBuzzCandidate) {
      if (rms < this.noiseFloorRms) {
        this.noiseFloorRms = this.noiseFloorRms * 0.94 + rms * 0.06;
      } else if (rms < this.noiseFloorRms * 2.2) {
        this.noiseFloorRms = this.noiseFloorRms * 0.992 + rms * 0.008;
      }
    }
    this.noiseFloorRms = Math.min(0.06, Math.max(0.0015, this.noiseFloorRms));
    const noiseFloorDb = Math.max(-90, 20 * Math.log10(this.noiseFloorRms));

    // 4. Sustained duration accumulator with short dropout tolerance
    let triggered = false;
    let triggerDurationSec = 0;

    if (suppressDetection) {
      this.sustainedMs = 0;
      this.dropoutGraceMs = 0;
    } else if (isBuzzCandidate) {
      this.sustainedMs += dtMs;
      this.dropoutGraceMs = 0;
    } else if (this.sustainedMs > 0) {
      this.dropoutGraceMs += dtMs;
      if (this.dropoutGraceMs > 220) {
        this.sustainedMs = Math.max(0, this.sustainedMs - dtMs * 2.2);
        if (this.sustainedMs <= 10) {
          this.sustainedMs = 0;
          this.dropoutGraceMs = 0;
        }
      }
    }

    const requiredMs = Math.max(500, minBuzzDurationSec * 1000);
    const progressPercent = Math.min(100, Math.round((this.sustainedMs / requiredMs) * 100));

    if (!suppressDetection && this.sustainedMs >= requiredMs) {
      triggered = true;
      triggerDurationSec = Number((this.sustainedMs / 1000).toFixed(2));
      this.sustainedMs = 0;
      this.dropoutGraceMs = 0;
    }

    // 5. Signal quality assessment
    let signalQuality: SignalQualityLevel = 'Optimal';
    let signalSummary = 'Clean acoustic baseline. Low ambient interference.';
    if (noiseFloorDb > -34) {
      signalQuality = 'Noisy';
      signalSummary = 'Elevated background noise floor. Consider lowering sensitivity.';
    } else if (rmsDb < -62 && this.noiseFloorRms < 0.003) {
      signalQuality = 'Low Signal';
      signalSummary = 'Very quiet environment or low microphone gain.';
    } else if (noiseFloorDb > -44) {
      signalQuality = 'Moderate';
      signalSummary = 'Moderate ambient sound present. Speech filtering active.';
    }

    return {
      telemetry: {
        levelPercent,
        rmsDb,
        noiseFloorDb,
        dominantFreqHz,
        buzzBandRatio,
        harmonicScore: spectralContrastScore,
        steadinessScore,
        buzzConfidence,
        isBuzzCandidate,
        sustainedMs: this.sustainedMs,
        progressPercent,
        signalQuality,
        signalSummary,
      },
      triggered,
      triggerDurationSec,
    };
  }
}
