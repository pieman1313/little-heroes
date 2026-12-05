import './memory-pairs.css';
import { useState } from 'react';
import {
  GameStage,
  HomeButton,
  useGameSettings,
  usePictures,
  useProgress,
  type GameProps,
} from '@kit';
import { palette } from './heroes';
import { LEVELS } from './levels';
import { Park } from './Park';
import { useLoadedPhotos } from './photos';
import { Round } from './Round';

const GAME_ID = 'memory-pairs';

/** Sky above, meadow below, so the safe-area edges match the park. */
const BACKGROUND = `linear-gradient(${palette.park} 50%, ${palette.meadow} 50%)`;

/** Memory Pairs, "Hero Friends": flip cards to find pairs and gather a team of heroes. */
export default function Game({ exit }: GameProps) {
  const { level, recordRound } = useProgress(GAME_ID, LEVELS.length);
  const photos = useLoadedPhotos(usePictures(GAME_ID, 'cards'));
  const [settings, updateSettings] = useGameSettings(GAME_ID, { introduced: false });
  const [round, setRound] = useState(0);

  return (
    <GameStage background={BACKGROUND}>
      <Park />
      {photos && (
        <Round
          key={round}
          level={level}
          photos={photos}
          intro={!settings.introduced}
          onIntroShown={() => updateSettings({ introduced: true })}
          onFinished={recordRound}
          onPlayAgain={() => setRound((n) => n + 1)}
          exit={exit}
        />
      )}
      <HomeButton onExit={exit} />
    </GameStage>
  );
}
