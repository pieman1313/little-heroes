import './play.css';
import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { GameStage, HomeButton, SleepingHero, theme, type GameModule, type GameProps } from '@kit';

type GameScreen = ComponentType<GameProps>;

/** Game screens already loaded this session. Each game is its own chunk, loaded on first use. */
const loaded = new Map<string, GameScreen>();

type LoadState =
  { status: 'loading' } | { status: 'ready'; Game: GameScreen } | { status: 'failed' };

/** Shown only if a game takes more than 300 ms to load: a happy bouncing star. */
function Loading({ delayMs = 300 }: { delayMs?: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);
  return (
    <GameStage background={theme.colors.sky}>
      {visible && (
        <div className="play__loading" data-testid="loading">
          <svg viewBox="0 0 120 140" aria-hidden="true">
            <ellipse className="play__loading-shadow" cx="60" cy="128" rx="34" ry="8" />
            <path
              className="play__loading-star"
              d="M60 8 L74 40 L110 44 L83 68 L91 104 L60 86 L29 104 L37 68 L10 44 L46 40 Z"
              fill={theme.colors.sun}
              stroke={theme.colors.ink}
              strokeWidth="7"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </GameStage>
  );
}

/** What he sees instead of an error: a resting hero and the home button. */
function Resting({ onExit }: { onExit: () => void }) {
  return (
    <GameStage background={theme.colors.sky}>
      <div className="play__resting" data-testid="game-unavailable">
        <SleepingHero />
      </div>
      <HomeButton onExit={onExit} />
    </GameStage>
  );
}

interface BoundaryProps {
  onExit: () => void;
  children: ReactNode;
}

/** If a game can't load or crashes, show a resting hero and the home button: never an error. */
class GameErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    console.error('[game]', error);
  }

  override render() {
    return this.state.failed ? <Resting onExit={this.props.onExit} /> : this.props.children;
  }
}

/** Opens a game: lazy-loads its chunk and gives it `exit`. */
export function PlayScreen({ game, onExit }: { game: GameModule; onExit: () => void }) {
  const [state, setState] = useState<LoadState>(() => {
    const Game = loaded.get(game.id);
    return Game ? { status: 'ready', Game } : { status: 'loading' };
  });

  useEffect(() => {
    if (state.status !== 'loading') return;
    let cancelled = false;
    game.load().then(
      (module) => {
        loaded.set(game.id, module.default);
        if (!cancelled) setState({ status: 'ready', Game: module.default });
      },
      (error: unknown) => {
        console.error('[game] could not load', game.id, error);
        if (!cancelled) setState({ status: 'failed' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [game, state.status]);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'failed') return <Resting onExit={onExit} />;
  const { Game } = state;
  return (
    <GameErrorBoundary onExit={onExit}>
      <Game exit={onExit} />
    </GameErrorBoundary>
  );
}
