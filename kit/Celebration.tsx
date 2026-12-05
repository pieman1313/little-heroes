import './kit.css';
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { unseededRandom, type Rng } from './random';
import { sfx } from './sfx';
import { theme } from './theme';
import type { Point } from './types';
import { prefersReducedMotion } from './useReducedMotion';

export interface CelebrationProps {
  /** `small` for a found pair or a placed letter; `big` for the end of a round. */
  size?: 'small' | 'big';
  /** Burst origin inside the container, in CSS px. Default: the center. */
  at?: Point;
  /** Play the matching sound (`chime` or `fanfare`). Default true. */
  sound?: boolean;
  onDone?: () => void;
}

type Shape = 'star' | 'confetti' | 'dot';

/** A big burst mixes shapes in this rhythm; a small one is all stars. */
const BIG_SHAPES: readonly Shape[] = ['star', 'confetti', 'confetti', 'dot'];

interface Particle {
  shape: Shape;
  color: string;
  size: number;
  dx: number;
  dy: number;
  fall: number;
  spin: number;
  delay: number;
  duration: number;
}

function makeParticles(big: boolean, calm: boolean, rng: Rng): Particle[] {
  const count = big ? (calm ? 18 : 44) : calm ? 8 : 14;
  const palette = theme.celebration;
  return Array.from({ length: count }, (_, i) => {
    const angle = rng() * Math.PI * 2;
    const reach = big ? 180 + rng() * 320 : 60 + rng() * 110;
    const distance = calm ? reach * 0.6 : reach;
    const shape: Shape = big ? (BIG_SHAPES[i % BIG_SHAPES.length] ?? 'star') : 'star';
    return {
      shape,
      color: palette[Math.floor(rng() * palette.length)] ?? theme.colors.sun,
      size: shape === 'star' ? (big ? 28 : 22) + rng() * 14 : 12 + rng() * 8,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance * 0.85,
      fall: calm ? 0 : big ? 90 + rng() * 80 : 30,
      spin: calm ? 0 : (rng() - 0.5) * (big ? 720 : 360),
      delay: big ? rng() * 220 : rng() * 60,
      duration: (big ? 1300 : 750) + rng() * (big ? 400 : 200),
    };
  });
}

const STAR = 'M12 1 L15 8.5 L23 9.2 L17 14.5 L18.8 22.5 L12 18.3 L5.2 22.5 L7 14.5 L1 9.2 L9 8.5 Z';

function ParticleShape({ particle }: { particle: Particle }) {
  const { shape, color, size } = particle;
  if (shape === 'star') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size}>
        <path
          d={STAR}
          fill={color}
          stroke={theme.colors.ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  const style: CSSProperties = {
    width: shape === 'dot' ? size : size * 0.6,
    height: shape === 'dot' ? size : size * 1.3,
    borderRadius: shape === 'dot' ? '50%' : 3,
    background: color,
  };
  return <div style={style} />;
}

/**
 * A burst of stars (small) or stars and confetti (big), with a matching sound. Particles
 * fade smoothly: nothing flashes. Mount it to celebrate; give it a new `key` to celebrate
 * again.
 */
export function Celebration({ size = 'small', at, sound = true, onDone }: CelebrationProps) {
  const big = size === 'big';
  const [particles] = useState(() => makeParticles(big, prefersReducedMotion(), unseededRandom()));
  const layer = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const finished = useEffectEvent(() => onDone?.());

  useEffect(() => {
    if (sound && !played.current) {
      played.current = true;
      sfx.play(big ? 'fanfare' : 'chime');
    }
    const elements = Array.from(layer.current?.children ?? []) as HTMLElement[];
    const animations = elements.map((element, i) => {
      const p = particles[i] as Particle;
      return element.animate(
        [
          {
            opacity: 1,
            transform: 'translate(-50%, -50%) translate(0, 0) scale(0.3) rotate(0deg)',
          },
          {
            opacity: 1,
            offset: 0.55,
            transform: `translate(-50%, -50%) translate(${p.dx}px, ${p.dy}px) scale(1) rotate(${p.spin * 0.6}deg)`,
          },
          {
            opacity: 0,
            transform: `translate(-50%, -50%) translate(${p.dx}px, ${p.dy + p.fall}px) scale(0.9) rotate(${p.spin}deg)`,
          },
        ],
        {
          duration: p.duration,
          delay: p.delay,
          easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
          fill: 'both',
        },
      );
    });
    let cancelled = false;
    Promise.all(animations.map((a) => a.finished))
      .then(() => !cancelled && finished())
      .catch(() => {});
    return () => {
      cancelled = true;
      for (const animation of animations) animation.cancel();
    };
  }, [particles, big, sound]);

  const origin: CSSProperties = at ? { left: at.x, top: at.y } : { left: '50%', top: '50%' };
  return (
    <div ref={layer} className="lh-celebration" aria-hidden="true">
      {particles.map((particle, i) => (
        <div key={i} className="lh-particle" style={origin}>
          <ParticleShape particle={particle} />
        </div>
      ))}
    </div>
  );
}
