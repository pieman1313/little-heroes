import './kit.css';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { theme } from './theme';

export interface StageSize {
  width: number;
  height: number;
}

const StageSizeContext = createContext<StageSize>({ width: 0, height: 0 });

/** The size of the enclosing GameStage's safe area, in CSS px. */
export function useStageSize(): StageSize {
  return useContext(StageSizeContext);
}

export interface GameStageProps {
  children?: ReactNode;
  /** CSS background of the whole screen; it bleeds under the safe-area insets. */
  background?: string;
  /** Class and style for the safe-area frame the children are laid out in. */
  className?: string;
  style?: CSSProperties;
}

let hardenedStages = 0;

const prevent = (event: Event) => event.preventDefault();
const preventMultiTouch = (event: TouchEvent) => {
  if (event.touches.length > 1) event.preventDefault();
};

const DOCUMENT_GUARDS: [string, EventListener][] = [
  // iOS pinch-zoom gestures.
  ['gesturestart', prevent],
  ['gesturechange', prevent],
  ['gestureend', prevent],
  // A second finger never pans or zooms.
  ['touchmove', preventMultiTouch as EventListener],
  ['contextmenu', prevent],
  ['selectstart', prevent],
  ['dragstart', prevent],
  ['dblclick', prevent],
];

/** Document-level touch hardening, on while at least one stage is mounted. */
function useTouchHardening(): void {
  useEffect(() => {
    if (hardenedStages++ === 0) {
      for (const [type, listener] of DOCUMENT_GUARDS) {
        document.addEventListener(type, listener, { passive: false });
      }
    }
    return () => {
      if (--hardenedStages === 0) {
        for (const [type, listener] of DOCUMENT_GUARDS) {
          document.removeEventListener(type, listener);
        }
      }
    };
  }, []);
}

/**
 * Full-screen stage for a child's screen: landscape layout inside the safe area, touch
 * hardening (no zoom, scrolling, selection, callouts or context menus), and a "turn the
 * tablet" picture whenever the tablet is held in portrait.
 */
export function GameStage({ children, background, className, style }: GameStageProps) {
  useTouchHardening();
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<StageSize>(() =>
    typeof window === 'undefined'
      ? { width: 0, height: 0 }
      : { width: window.innerWidth, height: window.innerHeight },
  );

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height },
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lh-stage" style={background ? { background } : undefined}>
      <div
        ref={frame}
        className={className ? `lh-stage__frame ${className}` : 'lh-stage__frame'}
        style={style}
      >
        <StageSizeContext.Provider value={size}>{children}</StageSizeContext.Provider>
      </div>
      <PortraitOverlay />
    </div>
  );
}

const { ink, cloud, sun, sky, skyDeep } = theme.colors;

/** A tablet turning from portrait to landscape, with a curved arrow. */
function PortraitOverlay() {
  return (
    <div className="lh-portrait" aria-hidden="true">
      <svg viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="132" fill={skyDeep} opacity="0.35" />
        <g className="lh-portrait__arrow" fill="none" stroke={cloud} strokeLinecap="round">
          <path d="M240 96 A104 104 0 0 0 150 46" strokeWidth="14" />
          <path
            d="M160 22 L146 46 L170 62"
            strokeWidth="14"
            strokeLinejoin="round"
            transform="rotate(-8 150 46)"
          />
        </g>
        <g className="lh-portrait__tablet">
          <rect x="98" y="62" width="104" height="176" rx="18" fill={ink} />
          <rect x="108" y="74" width="84" height="152" rx="8" fill={sky} />
          <circle cx="150" cy="150" r="22" fill={sun} stroke={ink} strokeWidth="5" />
          <path
            d="M150 136 L154 146 L164 147 L156 153 L159 163 L150 157 L141 163 L144 153 L136 147 L146 146 Z"
            fill={cloud}
          />
        </g>
      </svg>
    </div>
  );
}
