import { useEffect, useRef, useState } from 'react';
import { HintHand, sfx, theme, useIdle, useStageSize } from '@kit';
import { Banner, CrownArt, NextArt } from './art';

export interface FinishCardProps {
  /** The word as shown, separators included. */
  text: string;
  /** A `portrait` photo for the golden frame, when the parent set one. */
  photo?: string;
  onNext: () => void;
}

/** How long the card shows before its button appears, so stray taps can't hit it. */
const BUTTON_AFTER_MS = 1200;

const { ink, sun, cloud, coral, skyDeep } = theme.colors;

/** The finish card: the word in big gold letters on a banner, and the portrait if there is one. */
export function FinishCard({ text, photo, onNext }: FinishCardProps) {
  const { width, height } = useStageSize();
  const [ready, setReady] = useState(false);
  const [nudge, setNudge] = useState(0);
  const chosen = useRef(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), BUTTON_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  // Idle on the card: the hand taps the button.
  useIdle(8000, () => setNudge((n) => n + 1), ready);

  const chars = [...text].length;
  const fontSize = Math.round(
    Math.max(36, Math.min(height * (photo ? 0.12 : 0.15), (width * 0.86) / (chars * 0.74 + 3))),
  );
  const frame = Math.round(Math.min(height * 0.36, 280));

  return (
    <div className="lm-card" data-testid="finish-card" data-word={text}>
      {photo ? (
        <div className="lm-card__frame" style={{ width: frame, height: frame }}>
          <img src={photo} alt="" data-testid="portrait" draggable={false} />
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="45" fill="none" stroke={ink} strokeWidth="11" />
            <circle cx="50" cy="50" r="45" fill="none" stroke={sun} strokeWidth="6" />
            {[0, 90, 180, 270].map((angle, i) => (
              <circle
                key={angle}
                cx={50 + 45 * Math.cos((angle * Math.PI) / 180)}
                cy={50 + 45 * Math.sin((angle * Math.PI) / 180)}
                r="4.5"
                fill={[coral, skyDeep, coral, skyDeep][i]}
                stroke={ink}
                strokeWidth="2"
              />
            ))}
            <path
              d="M22 24A38 38 0 0 1 40 13"
              fill="none"
              stroke={cloud}
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.8"
            />
          </svg>
        </div>
      ) : (
        <div className="lm-card__crown" style={{ width: frame * 0.62, height: frame * 0.52 }}>
          <CrownArt />
        </div>
      )}
      <div className="lm-card__banner">
        <Banner text={text} fontSize={fontSize} />
      </div>
      <div className="lm-card__next" data-ready={ready}>
        <button
          ref={button}
          type="button"
          className="lm-next"
          aria-label="Next"
          onClick={() => {
            if (chosen.current) return;
            chosen.current = true;
            sfx.play('tap');
            onNext();
          }}
        >
          <NextArt />
        </button>
      </div>
      {nudge > 0 && <HintHand key={nudge} gesture="tap" at={button} />}
    </div>
  );
}
