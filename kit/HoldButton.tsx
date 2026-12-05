import './kit.css';
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { capturePointer } from './pointer';
import { theme } from './theme';

export interface HoldButtonProps {
  /** Accessible name; never shown. */
  label: string;
  /** How long it must be held, in ms. */
  holdMs: number;
  onComplete: () => void;
  /** The face of the button, drawn in a 100 × 100 viewBox inside the ring. */
  children: ReactNode;
  /** Button size in CSS px. */
  size?: number;
  ringColor?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A button that acts only after a deliberate hold: a ring fills while it's held, and
 * letting go early resets it with a little wiggle, a hint that it wants a hold. Follows one
 * finger; others are ignored.
 */
export function HoldButton({
  label,
  holdMs,
  onComplete,
  children,
  size = 96,
  ringColor = theme.colors.sun,
  className,
  style,
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [nudge, setNudge] = useState(false);
  const pointer = useRef<number | null>(null);

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    if (pointer.current !== null) return;
    pointer.current = event.pointerId;
    capturePointer(event.currentTarget, event.pointerId);
    setHolding(true);
  };

  const stop = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    setHolding(false);
    // Let go too soon: wiggle.
    if (event.type === 'pointerup') setNudge(true);
  };

  return (
    <button
      type="button"
      aria-label={label}
      className={className ? `lh-hold ${className}` : 'lh-hold'}
      data-holding={holding}
      data-nudge={nudge}
      style={
        {
          ...style,
          '--lh-hold-size': `${size}px`,
          '--lh-hold-ms': `${holdMs}ms`,
        } as CSSProperties
      }
      onPointerDown={start}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(event) => event.preventDefault()}
      onAnimationEnd={(event) => {
        if (event.animationName === 'lh-wiggle') setNudge(false);
        if (event.animationName !== 'lh-ring-fill' || pointer.current === null) return;
        pointer.current = null;
        setHolding(false);
        onComplete();
      }}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g className="lh-hold__face">{children}</g>
        <circle
          className="lh-hold__ring"
          cx="50"
          cy="50"
          r="46"
          pathLength={100}
          stroke={ringColor}
          transform="rotate(-90 50 50)"
        />
      </svg>
    </button>
  );
}
