import { useRef, useState, type CSSProperties } from 'react';
import {
  AllDone,
  Celebration,
  GameStage,
  HintHand,
  HomeButton,
  SFX_NAMES,
  SleepingHero,
  sfx,
  theme,
} from '@kit';
import { navigate } from '../router';

/** Development only (`#/dev/kit`): every kit component on one screen, to check by eye. */
export default function KitPlayground() {
  const [celebration, setCelebration] = useState<{ size: 'small' | 'big'; key: number } | null>(
    null,
  );
  const [hint, setHint] = useState<{ gesture: 'tap' | 'drag'; key: number } | null>(null);
  const [allDone, setAllDone] = useState(false);
  const from = useRef<HTMLDivElement>(null);
  const to = useRef<HTMLDivElement>(null);
  const button: CSSProperties = {
    minHeight: 48,
    padding: '8px 14px',
    border: `3px solid ${theme.colors.ink}`,
    borderRadius: 14,
    background: theme.colors.cloud,
    font: '600 16px system-ui',
  };
  const target: CSSProperties = {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 24,
    border: `5px solid ${theme.colors.ink}`,
  };

  return (
    <GameStage background={theme.colors.sky}>
      <HomeButton onExit={() => navigate('/', { replace: true })} />
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 130,
          right: 24,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <button style={button} onClick={() => setCelebration({ size: 'small', key: Date.now() })}>
          small celebration
        </button>
        <button style={button} onClick={() => setCelebration({ size: 'big', key: Date.now() })}>
          big celebration
        </button>
        <button style={button} onClick={() => setHint({ gesture: 'tap', key: Date.now() })}>
          hint tap
        </button>
        <button style={button} onClick={() => setHint({ gesture: 'drag', key: Date.now() })}>
          hint drag
        </button>
        <button style={button} onClick={() => setAllDone(true)}>
          all done
        </button>
        {SFX_NAMES.map((name) => (
          <button key={name} style={button} onClick={() => sfx.play(name)}>
            {name}
          </button>
        ))}
      </div>
      <div ref={from} style={{ ...target, left: 180, top: 360, background: theme.colors.sun }} />
      <div ref={to} style={{ ...target, left: 620, top: 300, background: theme.colors.mint }} />
      <div style={{ position: 'absolute', right: 40, bottom: 30, width: 360, height: 240 }}>
        <SleepingHero />
      </div>
      {celebration && <Celebration key={celebration.key} size={celebration.size} />}
      {hint &&
        (hint.gesture === 'tap' ? (
          <HintHand key={hint.key} gesture="tap" at={from} onDone={() => setHint(null)} />
        ) : (
          <HintHand
            key={hint.key}
            gesture="drag"
            path={[from, { x: 420, y: 250 }, to]}
            onDone={() => setHint(null)}
          />
        ))}
      {allDone && (
        <AllDone onPlayAgain={() => setAllDone(false)} onHome={() => setAllDone(false)} />
      )}
    </GameStage>
  );
}
