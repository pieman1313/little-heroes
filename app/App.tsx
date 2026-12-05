import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { findGame } from './games';
import { Home } from './home/Home';
import { ParentArea } from './parent/ParentArea';
import { PlayScreen } from './play/PlayScreen';
import { usePlayTimeTracker } from './playtime';
import { applyUpdate, useUpdateWaiting } from './pwa';
import { navigate, parseRoute, useRoute, type Route } from './router';
import { canApplyUpdate, UPDATE_DELAY_MS } from './updatePolicy';

/** A development-only page that shows every kit component: `#/dev/kit`. */
const KitPlayground = import.meta.env.DEV ? lazy(() => import('./dev/KitPlayground')) : null;

export function App({ firstLaunch }: { firstLaunch: boolean }) {
  const route = useRoute();
  const [gateOpen, setGateOpen] = useState(false);
  // The parent area opens only through the gate, or once on first launch.
  const [parentUnlocked, setParentUnlocked] = useState(firstLaunch);
  const [welcome, setWelcome] = useState(firstLaunch);
  const waiting = useUpdateWaiting();

  const game = route.name === 'play' ? findGame(route.gameId) : undefined;
  const blocked =
    (route.name === 'parent' && !parentUnlocked) ||
    (route.name === 'play' && !game) ||
    (route.name === 'kit' && !KitPlayground);
  const screen: Route['name'] = blocked ? 'home' : route.name;

  // A screen that can't be shown (a locked parent page, an unknown game) sends him home.
  useEffect(() => {
    if (screen === 'home' && route.name !== 'home') navigate('/', { replace: true });
  }, [screen, route.name]);

  // Leaving the parent area locks it again.
  useEffect(() => {
    const onHashChange = () => {
      if (parseRoute(location.hash).name !== 'parent') {
        setParentUnlocked(false);
        setWelcome(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // A downloaded update is applied only while the home screen is showing, never in a game.
  useEffect(() => {
    if (!canApplyUpdate({ route: screen, waiting, gateOpen })) return;
    const timer = window.setTimeout(applyUpdate, UPDATE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [screen, waiting, gateOpen]);

  usePlayTimeTracker(screen === 'play');

  const goHome = useCallback(() => navigate('/', { replace: true }), []);
  const openParentArea = useCallback(() => {
    setGateOpen(false);
    setParentUnlocked(true);
    navigate('/parent/child');
  }, []);

  if (screen === 'play' && game) {
    return <PlayScreen key={game.id} game={game} onExit={goHome} />;
  }
  if (screen === 'parent' && route.name === 'parent') {
    return (
      <ParentArea page={route.page} gameId={route.gameId} welcome={welcome} onClose={goHome} />
    );
  }
  if (screen === 'kit' && KitPlayground) {
    return (
      <Suspense fallback={null}>
        <KitPlayground />
      </Suspense>
    );
  }
  return <Home gateOpen={gateOpen} onGateOpenChange={setGateOpen} onGatePassed={openParentArea} />;
}
