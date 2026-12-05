import { theme } from '@kit';

const { ink, cloud, sun, grass, sky } = theme.colors;
const outline = { stroke: ink, strokeWidth: 6, strokeLinejoin: 'round' } as const;

function Cloud({
  x,
  y,
  scale,
  className,
}: {
  x: number;
  y: number;
  scale: number;
  className: string;
}) {
  return (
    <g className={className}>
      <path
        transform={`translate(${x} ${y}) scale(${scale})`}
        d="M20 60C0 60 -4 34 16 30C16 10 44 0 58 16C66 -2 100 -2 106 20C124 14 140 30 132 46C146 50 144 60 130 60Z"
        fill={cloud}
        {...outline}
        strokeWidth={6 / scale}
      />
    </g>
  );
}

/** A sunny sky over rolling hills, calm so the tiles stand out. */
export function HomeBackground() {
  return (
    <svg
      className="home__background"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <rect width="1200" height="800" fill={sky} />
      <circle cx="1040" cy="150" r="200" fill={cloud} opacity="0.12" />
      <g>
        <circle cx="110" cy="96" r="54" fill={sun} {...outline} />
        <circle cx="96" cy="84" r="12" fill={cloud} opacity="0.5" />
      </g>
      <Cloud className="home__cloud home__cloud--a" x={260} y={70} scale={1.1} />
      <Cloud className="home__cloud home__cloud--b" x={760} y={40} scale={0.8} />
      <Cloud className="home__cloud home__cloud--c" x={980} y={210} scale={0.65} />
      <path
        d="M-20 700C200 610 420 640 640 700C820 750 1000 660 1220 640L1220 820L-20 820Z"
        fill="#62bf4a"
        {...outline}
      />
      <path
        d="M-20 740C240 690 520 720 760 760C940 790 1080 740 1220 720L1220 820L-20 820Z"
        fill={grass}
        {...outline}
      />
    </svg>
  );
}

/** The night sky behind the sleeping hero when play time is used up. */
export function NightBackground() {
  const stars = [
    [120, 120],
    [300, 70],
    [520, 150],
    [760, 90],
    [940, 170],
    [1080, 80],
    [210, 300],
    [1010, 330],
  ] as const;
  return (
    <svg
      className="home__background"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <rect width="1200" height="800" fill={theme.colors.night} />
      <circle cx="1000" cy="160" r="70" fill={sun} {...outline} />
      <circle cx="1030" cy="140" r="62" fill={theme.colors.night} />
      {stars.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={cloud} opacity="0.8" />
      ))}
      <path
        d="M-20 720C240 670 520 700 760 740C940 770 1080 720 1220 700L1220 820L-20 820Z"
        fill="#2c3a7a"
        {...outline}
      />
    </svg>
  );
}
