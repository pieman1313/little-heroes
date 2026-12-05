import { GameStage, HomeButton, theme, useStageSize, type StageSize } from '@kit';
import { COLORS, NIGHT } from './art';
import { layoutShape } from './layout';
import { ALPHABET, BASELINE, CAP_LINE, LETTERS } from './letters';
import { measureStrokes } from './measure';
import { PLANS, ROAD_WIDTH } from './rounds';
import { SHAPES } from './shapes';
import { headingAt, makeTrack, pointAt } from './track';

/**
 * Development only (`#/play/drive-the-road?debug=letters`, or `?debug=shapes`): every letter or
 * shape on one sheet, each stroke in its own color with a numbered start and arrows showing the
 * way, over the road as wide as the game draws it at this screen size.
 */

const { ink, sun, mint, coral, sky, grape, orange } = theme.colors;
const STROKE_COLORS = [sun, mint, coral, sky, grape, orange];

interface Item {
  label: string;
  strokes: readonly string[];
  roadWidth: number;
}

export default function DebugSheet({
  kind,
  exit,
}: {
  kind: 'letters' | 'shapes';
  exit: () => void;
}) {
  return (
    <GameStage background={NIGHT}>
      <Sheet kind={kind} />
      <HomeButton onExit={exit} />
    </GameStage>
  );
}

function Sheet({ kind }: { kind: 'letters' | 'shapes' }) {
  const stage = useStageSize();
  const items: Item[] =
    kind === 'letters'
      ? ALPHABET.map((letter) => ({
          label: letter,
          strokes: LETTERS[letter] ?? [],
          roadWidth: ROAD_WIDTH.medium,
        }))
      : PLANS.flatMap((plan) =>
          plan.kind === 'shapes'
            ? plan.names.map((name) => ({
                label: name,
                strokes: SHAPES[name],
                roadWidth: plan.roadWidth,
              }))
            : [],
        );
  const columns = kind === 'letters' ? 8 : 5;
  const rows = Math.ceil(items.length / columns);
  const left = 128;
  const top = 12;
  const cell = Math.max(
    40,
    Math.min((stage.width - left - 12) / columns, (stage.height - top - 12) / rows),
  );
  return (
    <div
      data-testid="debug-sheet"
      style={{
        position: 'absolute',
        left,
        top,
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, ${cell}px)`,
      }}
    >
      {items.map((item) => (
        <Cell key={item.label} item={item} size={cell} stage={stage} lines={kind === 'letters'} />
      ))}
    </div>
  );
}

function Cell({
  item,
  size,
  stage,
  lines,
}: {
  item: Item;
  size: number;
  stage: StageSize;
  lines: boolean;
}) {
  const measured = measureStrokes(item.strokes);
  // The road as wide as the game draws it next to this letter or shape on this screen.
  const band = item.roadWidth / layoutShape(measured, stage, item.roadWidth).fit.scale;
  const color = (i: number) => STROKE_COLORS[i % STROKE_COLORS.length];
  return (
    <svg viewBox="-8 -8 116 116" width={size} height={size} data-letter={item.label}>
      <rect
        width="100"
        height="100"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.25"
        strokeWidth="0.5"
        strokeDasharray="2 2"
      />
      {lines &&
        [CAP_LINE, BASELINE].map((y) => (
          <path
            key={y}
            d={`M 0 ${y} L 100 ${y}`}
            stroke={sun}
            strokeOpacity="0.3"
            strokeWidth="0.5"
          />
        ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {item.strokes.map((d, i) => (
          <path
            key={`road-${i}`}
            d={d}
            stroke={COLORS.road}
            strokeOpacity="0.6"
            strokeWidth={band}
          />
        ))}
        {item.strokes.map((d, i) => (
          <path key={`line-${i}`} d={d} stroke={color(i)} strokeWidth="1.6" />
        ))}
      </g>
      {measured.map((stroke, i) => {
        const track = makeTrack(stroke.points, stroke.length);
        const start = pointAt(track, 0);
        return (
          <g key={i}>
            {[0.5, 1].map((share) => {
              const at = pointAt(track, track.length * share);
              const angle = headingAt(track, track.length * share, 1.5);
              return (
                <path
                  key={share}
                  d="M -3 -2.6 L 2 0 L -3 2.6 Z"
                  fill={color(i)}
                  stroke={ink}
                  strokeWidth="0.5"
                  transform={`translate(${at.x} ${at.y}) rotate(${angle}) scale(1.4)`}
                />
              );
            })}
            <circle
              cx={start.x}
              cy={start.y}
              r="4.4"
              fill={color(i)}
              stroke={ink}
              strokeWidth="0.8"
            />
            <text
              x={start.x}
              y={start.y + 1.8}
              fontSize="5.4"
              fontWeight="700"
              textAnchor="middle"
              fill={ink}
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      <text x="-5" y="3" fontSize="9" fill="#ffffff" fontFamily={theme.font.letters}>
        {item.label}
      </text>
    </svg>
  );
}
