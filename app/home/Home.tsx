import './home.css';
import { useEffect, useState } from 'react';
import { GameStage, SleepingHero, theme } from '@kit';
import { games } from '../games';
import { usePlayTime } from '../playtime';
import { navigate } from '../router';
import { GameTile } from './GameTile';
import { GearButton } from './GearButton';
import { HomeBackground, NightBackground } from './HomeBackground';
import { ParentGate } from './ParentGate';

interface HomeProps {
  gateOpen: boolean;
  onGateOpenChange: (open: boolean) => void;
  onGatePassed: () => void;
}

/** How long the tapped tile bounces before its game opens, in ms. */
const OPEN_AFTER_MS = 300;

/**
 * His menu: one big picture tile per game, in rows of three in landscape, and a small gear for
 * grown-ups. When today's play time is used up, a sleeping hero takes the tiles' place.
 */
export function Home({ gateOpen, onGateOpenChange, onGatePassed }: HomeProps) {
  const { timeUp } = usePlayTime();
  const [chosen, setChosen] = useState<string | null>(null);

  useEffect(() => {
    if (!chosen) return;
    const timer = window.setTimeout(
      () => navigate(`/play/${encodeURIComponent(chosen)}`, { replace: true }),
      OPEN_AFTER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [chosen]);

  return (
    <GameStage background={timeUp ? theme.colors.night : theme.colors.sky}>
      {timeUp ? <NightBackground /> : <HomeBackground />}
      {timeUp ? (
        <div className="home__rest" data-testid="rest">
          <SleepingHero />
        </div>
      ) : (
        <div className="home__area">
          <div className="home__tiles">
            {games.map((game) => (
              <GameTile
                key={game.id}
                game={game}
                locked={chosen !== null || gateOpen}
                onChoose={(next) => setChosen(next.id)}
              />
            ))}
          </div>
        </div>
      )}
      <GearButton onOpen={() => onGateOpenChange(true)} />
      {gateOpen && <ParentGate onPass={onGatePassed} onClose={() => onGateOpenChange(false)} />}
    </GameStage>
  );
}
