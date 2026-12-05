import { GameStage, HomeButton } from '@kit';
import { WORLD } from './art';
import { HeroFigure, POSES } from './Hero';
import { DANCES, WAVE } from './poses';

/** Every pose, as the hero and as a silhouette, on one sheet (`?debug=poses`): development only. */
export default function PoseSheet({ exit }: { exit: () => void }) {
  const dances = Object.entries({ ...DANCES, wave: WAVE }).flatMap(([name, dance]) =>
    dance.frames.slice(0, -1).map((frame, i) => [`${name} ${i + 1}`, frame.pose] as const),
  );
  const all = [...Object.entries(POSES), ...dances];
  return (
    <GameStage background={WORLD.night}>
      <div
        style={{
          position: 'absolute',
          inset: '110px 16px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
          overflow: 'auto',
        }}
      >
        {all.map(([name, pose]) => (
          <div key={name} data-pose-name={name} style={{ display: 'flex', height: 300 }}>
            <div style={{ flex: 1, background: WORLD.nightHigh }}>
              <HeroFigure pose={pose} />
            </div>
            <div style={{ flex: 1, background: '#ffffff' }}>
              <HeroFigure pose={pose} flat={WORLD.night} />
            </div>
          </div>
        ))}
      </div>
      <HomeButton onExit={exit} />
    </GameStage>
  );
}
