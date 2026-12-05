import { useLayoutEffect, useRef } from 'react';
import { Pizza, TokenArt, WORLD } from './art';
import type { Size } from './layout';
import { arc } from './motion';
import { PLAYER_COUNT, type TokenId } from './race';

export interface PickScreenProps {
  choices: TokenId[];
  picks: TokenId[];
  /** Whose pick it is, or null once both seats are taken. */
  seat: number | null;
  /** The token this seat picked last time: it bounces gently as a suggestion. */
  suggestion: TokenId | null;
  photos: readonly string[];
  stage: Size;
  calm: boolean;
  onPick: (token: TokenId) => void;
}

const CHOICE_LABELS: Record<string, string> = {
  green: 'Green ninja',
  yellow: 'Yellow ninja',
  pink: 'Pink ninja',
  teal: 'Teal ninja',
  robot: 'Robot ninja',
};

function choiceLabel(token: TokenId): string {
  return CHOICE_LABELS[token] ?? `Photo ${Number(token.slice('photo:'.length)) + 1}`;
}

/**
 * Each player taps a token: a row of four ninja kids, any photos, and the robot-ninja for the
 * computer. A big glowing ring shows whose pick it is; the picked token jumps into its seat.
 */
export function PickScreen(props: PickScreenProps) {
  const { choices, picks, seat, suggestion, photos, stage, calm } = props;
  const buttons = useRef(new Map<TokenId, HTMLButtonElement>());
  const seated = useRef<(HTMLDivElement | null)[]>([]);
  const shown = useRef(0);

  // A new pick jumps from its place in the row into its seat.
  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = picks.length;
    if (picks.length <= before) return;
    const index = picks.length - 1;
    const token = picks[index];
    const target = seated.current[index];
    const from = token ? buttons.current.get(token) : undefined;
    if (!target || !from) return;
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.bottom - b.bottom;
    const animation = arc(target, { dx, dy }, calm ? 30 : 140, calm ? 260 : 560);
    return () => animation.finish();
  }, [picks, calm]);

  const seatSize = Math.round(Math.min(stage.height * 0.36, stage.width * 0.26));
  const seatTop = Math.round(stage.height * 0.1);
  const centers = [stage.width * 0.3, stage.width * 0.7];
  const gap = 14;
  const spacer = 26;
  const choiceWidth = Math.floor(
    Math.min(150, (stage.width - 80 - (choices.length - 1) * gap - spacer) / choices.length),
  );
  const choiceHeight = Math.round(choiceWidth * 1.25);
  const ledge = Math.round(stage.height * 0.86);

  return (
    <div className="nr-pick" data-testid="pick-screen">
      <div className="nr-pick__roofs" style={{ top: ledge }}>
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} style={{ background: i % 2 ? WORLD.roofA : WORLD.roofB }} />
        ))}
      </div>
      <div
        className="nr-pick__pizza"
        style={{
          left: stage.width / 2 - seatSize * 0.32,
          top: seatTop + seatSize * 0.42,
          width: seatSize * 0.64,
        }}
      >
        <Pizza />
      </div>
      {Array.from({ length: PLAYER_COUNT }, (_, i) => {
        const token = picks[i];
        return (
          <div
            key={i}
            className="nr-seat"
            data-seat={i}
            data-token={token ?? ''}
            data-picking={seat === i}
            style={{
              left: (centers[i] ?? 0) - seatSize / 2,
              top: seatTop,
              width: seatSize,
              height: seatSize,
            }}
          >
            <div className="nr-seat__ring" />
            {token && (
              <div
                ref={(element) => {
                  seated.current[i] = element;
                }}
                className="nr-seat__token"
              >
                <TokenArt token={token} photos={photos} pose={seat === null ? 'win' : 'idle'} />
              </div>
            )}
          </div>
        );
      })}
      <div className="nr-choices" style={{ top: ledge - choiceHeight - 2, gap }}>
        {choices.map((token) => {
          const taken = picks.includes(token);
          const suggested = seat !== null && !taken && token === suggestion;
          return (
            <button
              key={token}
              type="button"
              className="nr-choice"
              aria-label={choiceLabel(token)}
              aria-disabled={taken || seat === null}
              data-choice={token}
              data-taken={taken}
              data-suggested={suggested}
              style={{
                width: choiceWidth,
                height: choiceHeight,
                marginLeft: token === 'robot' ? spacer : 0,
              }}
              ref={(element) => {
                if (element) buttons.current.set(token, element);
                else buttons.current.delete(token);
              }}
              onPointerDown={(event) => {
                if (event.isPrimary && !taken && seat !== null) props.onPick(token);
              }}
              onClick={(event) => {
                if (event.detail === 0 && !taken && seat !== null) props.onPick(token);
              }}
            >
              <span className="nr-choice__art">
                <TokenArt token={token} photos={photos} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
