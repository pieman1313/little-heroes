import { useEffect, useEffectEvent } from 'react';

const ACTIVITY = ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel'] as const;

/**
 * Calls `onIdle` after `ms` without a touch, and again every `ms` while it stays idle.
 * Any touch restarts the wait; nothing counts while the app is hidden or `active` is false.
 */
export function useIdle(ms: number, onIdle: () => void, active = true): void {
  const fire = useEffectEvent(onIdle);

  useEffect(() => {
    if (!active) return;
    let timer: number | undefined;
    const tick = () => {
      fire();
      timer = window.setTimeout(tick, ms);
    };
    const restart = () => {
      window.clearTimeout(timer);
      timer = document.visibilityState === 'visible' ? window.setTimeout(tick, ms) : undefined;
    };
    restart();
    for (const type of ACTIVITY) {
      window.addEventListener(type, restart, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', restart);
    return () => {
      window.clearTimeout(timer);
      for (const type of ACTIVITY) window.removeEventListener(type, restart, { capture: true });
      document.removeEventListener('visibilitychange', restart);
    };
  }, [ms, active]);
}
