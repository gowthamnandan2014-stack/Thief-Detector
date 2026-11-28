export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

export const THIEF_NOTIFICATION_TITLE = '🚨 HOMEGUARD AI - POSSIBLE THIEF!';
export const THIEF_NOTIFICATION_BODY =
  'Suspicious activity detected near your home! A buzzing sound has been detected. Please check your surroundings.';

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function dispatchSecurityPushNotification(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body: THIEF_NOTIFICATION_BODY,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'homeguard-thief-alert',
    requireInteraction: true,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(THIEF_NOTIFICATION_TITLE, options);
        return true;
      }
    }
  } catch {
    // Fallback to standard Notification constructor below
  }

  try {
    new Notification(THIEF_NOTIFICATION_TITLE, options);
    return true;
  } catch {
    return false;
  }
}

export function triggerAlertVibration(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    return navigator.vibrate([320, 120, 320, 120, 480]);
  } catch {
    return false;
  }
}

export function playAlertSirenChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [
      { start: 0, duration: 0.16, freq: 880 },
      { start: 0.2, duration: 0.16, freq: 698.46 },
      { start: 0.4, duration: 0.24, freq: 987.77 },
    ];

    tones.forEach(({ start, duration, freq }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context autoplay errors
  }
}
