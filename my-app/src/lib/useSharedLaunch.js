import { useCallback, useEffect, useRef, useState } from 'react';
import { joinCountdown } from './sync';

/* The same for all three launches:
   /page          the guest's screen, with the button
   /page?console  the team's screen: plays along, no button to press by accident
   /page#key      the guest's screen when the server has a LAUNCH_KEY */
export const isConsole = new URLSearchParams(window.location.search).has('console');
const launchKey = window.location.hash.slice(1);

/** name: 'site', 'trailer' or 'registrations'. begin(startAt) is called when it is launched on any screen;
    startAt is on this page's own clock (performance.now) and may be a moment ahead, or already past.
    It is called again with every message while the launch runs, so begin must ignore repeats. */
export function useSharedLaunch(name, begin) {
  const [server, setServer] = useState({ online: false, screens: 0, locked: false });
  const [pressed, setPressed] = useState(false);
  const [refused, setRefused] = useState(false);
  const line = useRef(null);

  useEffect(() => {
    line.current = joinCountdown(name, {
      onState({ startAt, screens, locked }) {
        setServer((was) => ({ ...was, screens, locked }));
        if (startAt !== null) begin(startAt);
      },
      onLine: (online) => setServer((was) => (was.online === online ? was : { ...was, online })),
    });
    return () => line.current.leave();
  }, [name, begin]);

  const launch = useCallback(async () => {
    setPressed(true);
    setRefused(false);
    try {
      await line.current.launch(launchKey);
    } catch (e) {
      if (e.refused) setRefused(true);
      // the server can't be reached: the guest's moment still happens, on this screen only
      else begin(performance.now());
    }
    setPressed(false);
  }, [begin]);
  const leave = useCallback(() => line.current?.leave(), []);

  return { server, pressed, refused, launch, leave, canLaunch: !isConsole && (!server.locked || launchKey !== '') };
}
