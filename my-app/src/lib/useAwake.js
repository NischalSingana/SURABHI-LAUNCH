import { useEffect } from 'react';

/** Keeps the screen from going to sleep while everyone waits for the launch. */
export function useAwake() {
  useEffect(() => {
    let lock;
    const hold = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      document.removeEventListener('visibilitychange', hold);
      lock?.release();
    };
  }, []);
}
