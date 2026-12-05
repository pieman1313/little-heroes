import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Service worker registration, in prompt mode: a new version installs in the background
 * and waits. The app applies it only while the home screen is showing (see updatePolicy.ts)
 * or at the next launch. The child never sees a prompt, and a game is never reloaded.
 */

let waiting = false;
let applyWaiting: ((reloadPage?: boolean) => Promise<void>) | undefined;
const listeners = new Set<() => void>();

const HOUR = 60 * 60 * 1000;

function watchForUpdates(registration: ServiceWorkerRegistration): void {
  let lastCheck = Date.now();
  const check = () => {
    if (!navigator.onLine || registration.installing) return;
    lastCheck = Date.now();
    registration.update().catch(() => {});
  };
  // The tablet may stay open for days: look for a new version every hour, and on return.
  window.setInterval(check, HOUR);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > HOUR / 6) check();
  });
}

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  applyWaiting = registerSW({
    immediate: true,
    onNeedRefresh() {
      waiting = true;
      listeners.forEach((listener) => listener());
    },
    onRegisteredSW(_url, registration) {
      if (registration) watchForUpdates(registration);
    },
    onRegisterError(error: unknown) {
      console.warn('[pwa] service worker registration failed', error);
    },
  });
}

/** True when a new version has been downloaded and is waiting. */
export function useUpdateWaiting(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => waiting,
  );
}

let applying = false;

/** Activates the waiting version; the page reloads once it takes over. */
export function applyUpdate(): void {
  if (!waiting || applying || !applyWaiting) return;
  applying = true;
  // Reload as soon as the new version controls the page. The plugin reloads only when this
  // page was controlled at registration; after a first visit it wasn't, and the page would
  // keep running old code (whose game chunks the new version no longer caches).
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
    once: true,
  });
  void applyWaiting(true);
}
