import { GameStage, HomeButton, SleepingHero, theme, type GameProps } from '@kit';
import { Tile } from './Tile';

/** Coming soon: the world's picture, a sleeping hero and the home button. */
export default function Game({ exit }: GameProps) {
  return (
    <GameStage background="#2f6bff">
      <div style={{ position: 'absolute', inset: 0, opacity: 0.55 }}>
        <Tile />
      </div>
      <div style={{ position: 'absolute', inset: '18% 20% 8%' }} data-testid="coming-soon">
        <SleepingHero
          color={'#bfe9ff'}
          accent={theme.colors.sun}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
      <HomeButton onExit={exit} />
    </GameStage>
  );
}
