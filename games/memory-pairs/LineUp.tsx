import type { CSSProperties } from 'react';
import type { Face } from './deal';
import { Hero } from './Hero';
import { FIGURE_ASPECT, type BoardLayout } from './layout';

interface LineUpProps {
  layout: BoardLayout;
  /** Face keys of the pairs found so far, in order. */
  found: readonly string[];
  faces: ReadonlyMap<string, Face>;
  /** The last pair is found: everyone jumps and cheers. */
  cheer: boolean;
}

/**
 * The team line-up along the bottom: one spot per pair, shown as an empty outline until
 * that pair is found. Heroes stand there and wave now and then; photos are circle badges.
 */
export function LineUp({ layout, found, faces, cheer }: LineUpProps) {
  const { lineup, slots, slot, figure } = layout;
  return (
    <div className="mp-lineup" data-testid="lineup" data-cheer={cheer}>
      {slots.map((spot, i) => {
        const key = found[i];
        const face = key === undefined ? undefined : faces.get(key);
        const style = {
          left: spot.x - slot / 2,
          top: lineup.y,
          width: slot,
          height: lineup.height,
          '--mp-figure': `${figure}px`,
          '--mp-figure-width': `${Math.round(figure * FIGURE_ASPECT)}px`,
          '--mp-badge': `${Math.round(Math.min(slot - 10, figure * 0.78))}px`,
          // Each hero waves at their own moment, and the cheer ripples along the line.
          '--mp-wave-delay': `${((i * 2.3) % 7).toFixed(1)}s`,
          '--mp-cheer-delay': `${i * 60}ms`,
        } as CSSProperties;
        return (
          <div
            key={i}
            className="mp-spot"
            data-filled={face !== undefined}
            data-face={face?.key}
            style={style}
          >
            <div className="mp-spot__ground" />
            {face && (
              <div className="mp-member">
                {face.kind === 'hero' ? (
                  <Hero look={face.look} className="mp-member__hero" />
                ) : (
                  <img className="mp-member__badge" src={face.src} alt="" draggable={false} />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
