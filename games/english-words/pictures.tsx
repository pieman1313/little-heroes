// The word pictures: one per word in a 0 0 200 200 box, in the sticker style (flat colors,
// thick dark outlines, rounded shapes). Plain everyday things: vehicles have no faces and
// nothing is drawn to look like a known character.
import { useId, type ReactNode } from 'react';
import { theme } from '@kit';

const INK = theme.colors.ink;
const o = {
  stroke: INK,
  strokeWidth: 6,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;
const o4 = { ...o, strokeWidth: 4 } as const;
const GLASS = '#bfe9ff';
const WHITE = '#ffffff';
const GREEN = '#4cb050';

/** A rounded tube with a sticker outline: a thick dark stroke under a colored one. */
function Tube({ d, color, width }: { d: string; color: string; width: number }) {
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={width + 11}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

/** Circles merged into one outlined blob (wool, clouds, tree tops, a mane). */
function Blob({ circles, fill }: { circles: [number, number, number][]; fill: string }) {
  return (
    <>
      {circles.map(([cx, cy, r], i) => (
        <circle key={`o${i}`} cx={cx} cy={cy} r={r} fill={INK} stroke={INK} strokeWidth={12} />
      ))}
      {circles.map(([cx, cy, r], i) => (
        <circle key={`f${i}`} cx={cx} cy={cy} r={r} fill={fill} />
      ))}
    </>
  );
}

function Eye({ x, y, r = 6 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.36} fill={WHITE} />
    </>
  );
}

// ---- Pets and farm ---------------------------------------------------------------------

function Cat() {
  const fur = '#f6a04d';
  return (
    <>
      <Tube d="M134 170 C172 170 180 128 160 106" color={fur} width={13} />
      <path d="M56 182 C52 134 70 112 100 112 C130 112 148 134 144 182 Z" fill={fur} {...o} />
      <path d="M82 182 C82 154 90 138 100 138 C110 138 118 154 118 182" fill="#fff3e0" {...o4} />
      <path d="M52 70 L56 20 L92 46 Z" fill={fur} {...o} />
      <path d="M148 70 L144 20 L108 46 Z" fill={fur} {...o} />
      <path d="M62 52 L63 33 L79 46 Z" fill="#ffb3c1" />
      <path d="M138 52 L137 33 L121 46 Z" fill="#ffb3c1" />
      <ellipse cx="100" cy="74" rx="52" ry="43" fill={fur} {...o} />
      <path d="M78 34 L84 50 M100 31 L100 48 M122 34 L116 50" {...o4} stroke="#d97f2b" />
      <Eye x={81} y={70} r={7} />
      <Eye x={119} y={70} r={7} />
      <path d="M92 84 L108 84 L100 92 Z" fill="#ff7b8a" {...o4} strokeWidth={3} />
      <path
        d="M100 92 Q95 101 87 96 M100 92 Q105 101 113 96"
        fill="none"
        {...o4}
        strokeWidth={3.5}
      />
      <path
        d="M68 86 L40 82 M68 93 L42 98 M132 86 L160 82 M132 93 L158 98"
        {...o4}
        strokeWidth={3}
      />
    </>
  );
}

function Dog() {
  const fur = '#c98a4b';
  const light = '#f6dcb4';
  const ear = '#8a5a32';
  return (
    <>
      <Tube d="M136 172 C162 168 170 146 164 126" color={fur} width={13} />
      <path d="M58 184 C54 138 72 118 100 118 C128 118 146 138 142 184 Z" fill={fur} {...o} />
      <path d="M82 184 C82 158 90 144 100 144 C110 144 118 158 118 184" fill={light} {...o4} />
      <ellipse cx="100" cy="74" rx="47" ry="45" fill={fur} {...o} />
      <path d="M60 42 C38 46 30 84 40 108 C52 114 64 100 68 80 Z" fill={ear} {...o} />
      <path d="M140 42 C162 46 170 84 160 108 C148 114 136 100 132 80 Z" fill={ear} {...o} />
      <ellipse cx="100" cy="96" rx="27" ry="21" fill={light} {...o4} />
      <path d="M95 104 Q100 120 105 104 Z" fill="#ff7b8a" {...o4} strokeWidth={3} />
      <path
        d="M100 92 L100 100 M100 100 Q92 108 85 102 M100 100 Q108 108 115 102"
        fill="none"
        {...o4}
        strokeWidth={3.5}
      />
      <ellipse cx="100" cy="86" rx="11" ry="8" fill={INK} />
      <Eye x={83} y={64} r={7} />
      <Eye x={117} y={64} r={7} />
    </>
  );
}

function Fish({ color = '#ff8a1f' }: { color?: string }) {
  return (
    <>
      <path d="M142 100 L184 64 L178 100 L184 136 Z" fill={color} {...o} />
      <path d="M72 66 C84 38 112 40 120 72 Z" fill={color} {...o} />
      <path d="M86 140 C92 158 108 160 114 136 Z" fill={color} {...o} />
      <path d="M18 100 C38 54 98 48 146 100 C98 152 38 146 18 100 Z" fill={color} {...o} />
      <path d="M60 78 C70 90 70 110 60 122" fill="none" {...o4} />
      <path
        d="M90 78 C98 92 98 108 90 122 M112 84 C118 94 118 106 112 116"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.35}
      />
      <circle cx="42" cy="94" r="10" fill={WHITE} {...o4} />
      <circle cx="40" cy="94" r="4.5" fill={INK} />
      <path d="M20 106 Q26 110 32 106" fill="none" {...o4} strokeWidth={3} />
    </>
  );
}

function Duck() {
  return (
    <>
      <path d="M84 168 L76 186 L100 186 Z M118 168 L112 186 L136 186 Z" fill="#ff9f43" {...o4} />
      <path
        d="M48 120 C48 92 78 84 106 92 C122 96 134 90 146 76 C156 98 162 114 160 130 C156 162 122 174 94 172 C64 170 48 148 48 120 Z"
        fill="#ffd23f"
        {...o}
      />
      <circle cx="70" cy="68" r="31" fill="#ffd23f" {...o} />
      <path d="M42 68 C30 64 16 68 12 76 C20 85 34 87 44 82 Z" fill="#ff9f43" {...o} />
      <Eye x={66} y={60} r={6} />
      <path d="M86 122 C100 104 130 108 138 124 C126 144 98 144 86 122 Z" fill="#ffc21a" {...o4} />
    </>
  );
}

function Cow() {
  const pink = '#f7a6b8';
  return (
    <>
      <path d="M66 52 C56 36 60 22 72 16 C72 30 78 40 86 46 Z" fill="#fff3d6" {...o4} />
      <path d="M134 52 C144 36 140 22 128 16 C128 30 122 40 114 46 Z" fill="#fff3d6" {...o4} />
      <path d="M60 66 C40 56 22 62 16 74 C30 86 50 82 64 78 Z" fill={WHITE} {...o} />
      <path d="M140 66 C160 56 178 62 184 74 C170 86 150 82 136 78 Z" fill={WHITE} {...o} />
      <path d="M58 72 C30 66 26 74 28 74 C40 80 50 78 58 76 Z" fill={pink} />
      <path d="M60 52 C60 34 140 34 140 52 L146 118 C146 130 54 130 54 118 Z" fill={WHITE} {...o} />
      <path d="M62 56 C78 50 94 62 90 80 C84 94 66 92 60 78 Z" fill={INK} />
      <path d="M122 40 C134 40 140 48 138 58 C130 62 120 56 118 48 Z" fill={INK} />
      <path
        d="M90 40 C96 32 104 32 110 40 C104 46 96 46 90 40 Z"
        fill="#fff3d6"
        {...o4}
        strokeWidth={3}
      />
      <circle cx="78" cy="78" r="9" fill={WHITE} />
      <Eye x={78} y={78} r={5.5} />
      <Eye x={122} y={78} r={6} />
      <ellipse cx="100" cy="132" rx="48" ry="31" fill={pink} {...o} />
      <ellipse cx="82" cy="132" rx="7" ry="9" fill="#c76b80" />
      <ellipse cx="118" cy="132" rx="7" ry="9" fill="#c76b80" />
      <path d="M86 150 Q100 158 114 150" fill="none" {...o4} strokeWidth={3.5} />
    </>
  );
}

function Pig() {
  const pink = '#f9a8bf';
  const dark = '#ee8aa7';
  return (
    <>
      <Tube d="M160 98 C176 88 182 104 172 108 C162 112 160 98 170 94" color={pink} width={4} />
      <rect x="56" y="128" width="22" height="40" rx="9" fill={dark} {...o} />
      <rect x="136" y="128" width="22" height="40" rx="9" fill={dark} {...o} />
      <rect x="78" y="132" width="22" height="40" rx="9" fill={pink} {...o} />
      <rect x="116" y="132" width="22" height="40" rx="9" fill={pink} {...o} />
      <ellipse cx="108" cy="112" rx="62" ry="44" fill={pink} {...o} />
      <circle cx="58" cy="98" r="36" fill={pink} {...o} />
      <path d="M48 66 L70 42 L80 72 Z" fill={dark} {...o4} />
      <ellipse cx="26" cy="106" rx="13" ry="17" fill="#ffc2d3" {...o} />
      <ellipse cx="22" cy="100" rx="3" ry="4.5" fill="#c76b80" />
      <ellipse cx="22" cy="112" rx="3" ry="4.5" fill="#c76b80" />
      <Eye x={52} y={90} r={6} />
      <path d="M42 120 Q50 126 58 120" fill="none" {...o4} strokeWidth={3.5} />
    </>
  );
}

/** A horse or a zebra: the same shape, a different coat. */
function Equine({ coat, mane, stripes }: { coat: string; mane: string; stripes: boolean }) {
  const clip = useId();
  const body =
    'M62 102 C62 82 80 76 102 78 L144 78 C162 78 170 94 166 112 C162 130 150 134 132 134 L86 134 C70 134 62 120 62 102 Z';
  const neck = 'M70 110 L48 58 C44 48 52 40 62 40 L78 42 C90 46 98 58 98 72 L98 104 Z';
  const head =
    'M64 36 C50 28 36 38 28 50 C20 62 12 74 22 81 C30 87 44 81 52 72 C60 64 72 52 64 36 Z';
  const shapes = [body, neck, head];
  return (
    <>
      <Tube d="M162 92 C178 104 180 128 172 152" color={mane} width={10} />
      {[70, 92, 128, 148].map((x) => (
        <g key={x}>
          <rect x={x} y={118} width={18} height={62} rx={7} fill={coat} {...o} />
          <rect x={x} y={168} width={18} height={14} rx={4} fill={INK} />
        </g>
      ))}
      {shapes.map((d) => (
        <path key={d} d={d} fill={coat} {...o} />
      ))}
      {stripes && (
        <>
          <clipPath id={clip}>
            {shapes.map((d) => (
              <path key={d} d={d} />
            ))}
          </clipPath>
          <g clipPath={`url(#${clip})`} stroke={INK} strokeWidth={8} strokeLinecap="round">
            {[100, 120, 140, 158].map((x) => (
              <path key={x} d={`M${x} 70 C${x - 8} 96 ${x + 6} 116 ${x - 4} 140`} fill="none" />
            ))}
            <path
              d="M54 58 L80 50 M60 74 L90 64 M66 90 L96 80 M40 46 L54 58 M34 60 L44 70"
              fill="none"
            />
          </g>
          {shapes.map((d) => (
            <path key={d} d={d} fill="none" {...o} />
          ))}
        </>
      )}
      <path
        d="M62 32 C78 34 92 50 100 70 L104 92 L94 94 C90 76 82 58 66 46 Z"
        fill={mane}
        {...o4}
      />
      <path d="M56 36 L60 16 L70 32 Z" fill={coat} {...o4} />
      <Eye x={44} y={50} r={4.5} />
      <circle cx="22" cy="70" r="2.5" fill={INK} />
      <path
        d="M22 78 Q28 81 34 78"
        fill="none"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </>
  );
}

const Horse = () => <Equine coat="#b0713f" mane="#5a3720" stripes={false} />;
const Zebra = () => <Equine coat={WHITE} mane={INK} stripes />;

function Sheep() {
  const face = '#3d3540';
  return (
    <>
      {[62, 84, 120, 142].map((x) => (
        <rect key={x} x={x} y={126} width={16} height={52} rx={6} fill={face} {...o4} />
      ))}
      <Blob
        fill="#f6f2ea"
        circles={[
          [70, 96, 26],
          [96, 82, 28],
          [126, 84, 27],
          [150, 102, 24],
          [134, 128, 24],
          [104, 132, 26],
          [76, 124, 24],
          [110, 106, 30],
        ]}
      />
      <ellipse cx="46" cy="98" rx="22" ry="28" fill={face} {...o} />
      <path d="M28 82 C16 80 10 88 12 94 C20 96 28 92 30 88 Z" fill={face} {...o4} />
      <Blob
        fill="#f6f2ea"
        circles={[
          [44, 70, 11],
          [56, 72, 9],
        ]}
      />
      <circle cx="40" cy="94" r="6" fill={WHITE} />
      <Eye x={40} y={94} r={3.5} />
    </>
  );
}

// ---- Food -------------------------------------------------------------------------------

function Apple() {
  return (
    <>
      <path
        d="M100 58 C86 44 50 44 42 78 C34 114 58 170 86 172 C94 172 96 168 100 168 C104 168 106 172 114 172 C142 170 166 114 158 78 C150 44 114 44 100 58 Z"
        fill="#e8423f"
        {...o}
      />
      <path
        d="M100 60 C100 44 104 34 112 24"
        fill="none"
        stroke={INK}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path d="M108 40 C120 20 148 20 154 30 C144 46 120 50 108 40 Z" fill={GREEN} {...o4} />
      <path
        d="M62 86 C60 104 64 120 72 130"
        fill="none"
        stroke={WHITE}
        strokeWidth={8}
        strokeLinecap="round"
        opacity={0.55}
      />
    </>
  );
}

function Banana() {
  return (
    <>
      <path
        d="M38 62 C42 122 86 164 154 152 C166 150 172 140 166 134 C112 140 76 110 64 58 C60 46 40 48 38 62 Z"
        fill="#ffd84d"
        {...o}
      />
      <path
        d="M54 70 C66 118 104 142 152 144"
        fill="none"
        stroke="#e5b530"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path d="M40 58 L34 38 L48 34 L54 54 Z" fill="#8a6a3a" {...o4} />
      <circle cx="166" cy="138" r="5" fill="#5a3f1e" />
    </>
  );
}

function Pizza() {
  return (
    <>
      <path d="M32 54 C76 34 124 34 168 54 L100 178 Z" fill="#ffd56b" {...o} />
      <path d="M24 52 C74 22 126 22 176 52 L166 70 C122 46 78 46 34 70 Z" fill="#e9a54a" {...o} />
      <circle cx="80" cy="86" r="13" fill="#d9473e" {...o4} />
      <circle cx="120" cy="92" r="12" fill="#d9473e" {...o4} />
      <circle cx="100" cy="128" r="11" fill="#d9473e" {...o4} />
      <path
        d="M128 112 C130 124 126 130 122 130"
        fill="none"
        stroke="#f0b93b"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </>
  );
}

function Cake() {
  return (
    <>
      <ellipse cx="100" cy="172" rx="76" ry="13" fill="#e6edf6" {...o4} />
      <rect x="36" y="104" width="128" height="64" rx="12" fill="#f7c98b" {...o} />
      <path
        d="M36 118 C36 106 42 100 56 100 L144 100 C158 100 164 106 164 118 C158 128 152 120 146 126 C140 136 132 122 126 128 C118 138 110 122 104 130 C96 138 90 122 82 128 C74 136 68 120 60 128 C52 134 42 124 36 118 Z"
        fill="#ff9fc6"
        {...o4}
      />
      {[
        [56, 146, '#74cdf5'],
        [80, 140, '#ffd23f'],
        [106, 150, '#35d0a5'],
        [130, 142, '#8c6cf0'],
        [148, 154, '#ff6b6b'],
      ].map(([x, y, fill]) => (
        <rect
          key={`${x}`}
          x={Number(x)}
          y={Number(y)}
          width={12}
          height={6}
          rx={3}
          fill={String(fill)}
        />
      ))}
      <rect x="92" y="58" width="16" height="44" rx="4" fill="#74cdf5" {...o4} />
      <path d="M92 70 L108 64 M92 84 L108 78 M92 98 L108 92" stroke={WHITE} strokeWidth={4} />
      <path d="M100 24 C112 38 112 50 100 56 C88 50 88 38 100 24 Z" fill="#ffb627" {...o4} />
    </>
  );
}

function Egg() {
  return (
    <>
      <ellipse cx="100" cy="80" rx="40" ry="54" fill="#fff8ec" {...o} />
      <path
        d="M78 54 C74 66 74 80 78 90"
        fill="none"
        stroke={WHITE}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path d="M86 146 L114 146 L120 168 L80 168 Z" fill="#3a9fe0" {...o} />
      <rect x="62" y="164" width="76" height="14" rx="7" fill="#3a9fe0" {...o} />
      <path
        d="M54 102 L146 102 C146 132 126 148 100 148 C74 148 54 132 54 102 Z"
        fill="#74cdf5"
        {...o}
      />
      <path
        d="M68 116 L132 116"
        stroke={WHITE}
        strokeWidth={5}
        strokeLinecap="round"
        opacity={0.7}
      />
    </>
  );
}

function Milk() {
  return (
    <>
      <path
        d="M78 30 L122 30 L122 50 C122 62 146 72 146 98 L146 170 C146 180 138 186 128 186 L72 186 C62 186 54 180 54 170 L54 98 C54 72 78 62 78 50 Z"
        fill={WHITE}
        {...o}
      />
      <rect x="72" y="14" width="56" height="20" rx="6" fill="#3a9fe0" {...o4} />
      <path d="M54 112 L146 112 L146 152 L54 152 Z" fill="#74cdf5" {...o4} />
      <path
        d="M100 118 C108 128 112 134 112 140 C112 146 106 150 100 150 C94 150 88 146 88 140 C88 134 92 128 100 118 Z"
        fill={WHITE}
        {...o4}
        strokeWidth={3}
      />
      <path
        d="M68 92 C66 100 66 160 68 168"
        fill="none"
        stroke="#e3eef8"
        strokeWidth={7}
        strokeLinecap="round"
      />
    </>
  );
}

function Cheese() {
  return (
    <>
      <path d="M26 98 L148 56 L178 102 Z" fill="#ffe27a" {...o} />
      <path d="M26 98 L178 102 L178 154 L26 150 Z" fill="#ffcf40" {...o} />
      <ellipse cx="64" cy="124" rx="12" ry="9" fill="#e9b422" />
      <ellipse cx="112" cy="132" rx="9" ry="7" fill="#e9b422" />
      <ellipse cx="150" cy="120" rx="10" ry="8" fill="#e9b422" />
      <ellipse cx="110" cy="84" rx="9" ry="5" fill="#f0c43a" />
      <ellipse cx="140" cy="76" rx="6" ry="3.5" fill="#f0c43a" />
    </>
  );
}

function Carrot() {
  return (
    <>
      <path d="M116 52 C104 32 106 16 118 10 C124 24 124 38 120 52 Z" fill={GREEN} {...o4} />
      <path d="M124 56 C128 34 142 26 154 30 C150 44 140 54 128 60 Z" fill={GREEN} {...o4} />
      <path d="M110 56 C94 40 78 38 70 46 C80 56 94 60 106 62 Z" fill={GREEN} {...o4} />
      <path
        d="M90 56 C112 44 140 50 146 66 C150 78 140 86 128 94 L58 176 C52 182 42 176 46 168 L98 84 C86 76 80 62 90 56 Z"
        fill="#ff8a1f"
        {...o}
      />
      <path
        d="M96 102 L110 110 M80 128 L92 134 M66 152 L76 156"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  );
}

// ---- Toys -------------------------------------------------------------------------------

function Ball({ color = '#e8423f' }: { color?: string }) {
  return (
    <>
      <circle cx="100" cy="100" r="72" fill={color} {...o} />
      <path
        d="M32 84 C70 108 130 108 168 84 L170 110 C130 134 70 134 30 110 Z"
        fill={WHITE}
        {...o4}
      />
      <path
        d="M62 56 C72 46 86 42 100 42"
        fill="none"
        stroke={WHITE}
        strokeWidth={9}
        strokeLinecap="round"
        opacity={0.55}
      />
    </>
  );
}

function Teddy() {
  const fur = '#c08552';
  const light = '#f0d2a8';
  return (
    <>
      <ellipse cx="54" cy="138" rx="16" ry="26" fill={fur} {...o} transform="rotate(24 54 138)" />
      <ellipse
        cx="146"
        cy="138"
        rx="16"
        ry="26"
        fill={fur}
        {...o}
        transform="rotate(-24 146 138)"
      />
      <ellipse cx="100" cy="146" rx="42" ry="38" fill={fur} {...o} />
      <ellipse cx="100" cy="152" rx="22" ry="20" fill={light} {...o4} />
      <circle cx="70" cy="178" r="16" fill={fur} {...o} />
      <circle cx="130" cy="178" r="16" fill={fur} {...o} />
      <circle cx="70" cy="178" r="7" fill={light} />
      <circle cx="130" cy="178" r="7" fill={light} />
      <circle cx="62" cy="38" r="18" fill={fur} {...o} />
      <circle cx="138" cy="38" r="18" fill={fur} {...o} />
      <circle cx="62" cy="38" r="8" fill={light} />
      <circle cx="138" cy="38" r="8" fill={light} />
      <circle cx="100" cy="72" r="44" fill={fur} {...o} />
      <ellipse cx="100" cy="88" rx="20" ry="15" fill={light} {...o4} />
      <ellipse cx="100" cy="82" rx="8" ry="6" fill={INK} />
      <path
        d="M100 88 L100 94 M100 94 Q94 100 90 96 M100 94 Q106 100 110 96"
        fill="none"
        {...o4}
        strokeWidth={3}
      />
      <circle cx="84" cy="64" r="6" fill={INK} />
      <circle cx="116" cy="64" r="6" fill={INK} />
      <path d="M100 118 L80 106 L80 130 Z M100 118 L120 106 L120 130 Z" fill="#e8423f" {...o4} />
      <circle cx="100" cy="118" r="6" fill="#e8423f" {...o4} strokeWidth={3} />
    </>
  );
}

function Doll() {
  const hair = '#ffcf40';
  return (
    <>
      <path d="M58 72 C58 28 142 28 142 72 L146 112 L54 112 Z" fill={hair} {...o} />
      <rect x="80" y="160" width="14" height="26" rx="5" fill="#ffd9c0" {...o4} />
      <rect x="106" y="160" width="14" height="26" rx="5" fill="#ffd9c0" {...o4} />
      <path
        d="M74 186 L96 186 M104 186 L126 186"
        stroke="#8c6cf0"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        d="M62 116 C52 124 48 136 50 146"
        fill="none"
        stroke={INK}
        strokeWidth={15}
        strokeLinecap="round"
      />
      <path
        d="M62 116 C52 124 48 136 50 146"
        fill="none"
        stroke="#ffd9c0"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path
        d="M138 116 C148 124 152 136 150 146"
        fill="none"
        stroke={INK}
        strokeWidth={15}
        strokeLinecap="round"
      />
      <path
        d="M138 116 C148 124 152 136 150 146"
        fill="none"
        stroke="#ffd9c0"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path d="M78 104 L122 104 L152 166 L48 166 Z" fill="#ff86bf" {...o} />
      <path d="M84 104 L100 118 L116 104" fill={WHITE} {...o4} />
      <circle cx="100" cy="72" r="34" fill="#ffd9c0" {...o} />
      <path d="M66 66 C70 40 130 40 134 66 C120 54 80 54 66 66 Z" fill={hair} {...o4} />
      <circle cx="54" cy="80" r="12" fill={hair} {...o4} />
      <circle cx="146" cy="80" r="12" fill={hair} {...o4} />
      <path
        d="M50 62 L62 70 L50 76 Z M150 62 L138 70 L150 76 Z"
        fill="#ff6b6b"
        {...o4}
        strokeWidth={3}
      />
      <circle cx="88" cy="74" r="4.5" fill={INK} />
      <circle cx="112" cy="74" r="4.5" fill={INK} />
      <circle cx="80" cy="86" r="5" fill="#ffa3b8" />
      <circle cx="120" cy="86" r="5" fill="#ffa3b8" />
      <path d="M92 88 Q100 96 108 88" fill="none" {...o4} strokeWidth={3.5} />
    </>
  );
}

function Kite({ color = '#2f80e4' }: { color?: string }) {
  return (
    <>
      <path
        d="M100 158 C86 170 114 178 98 194"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M92 168 L84 162 L84 176 Z M106 182 L114 176 L114 190 Z"
        fill={color}
        {...o4}
        strokeWidth={3}
      />
      <path d="M100 16 L158 78 L100 158 L42 78 Z" fill={color} {...o} />
      <path d="M100 16 L158 78 L100 78 Z M100 78 L42 78 L100 158 Z" fill={WHITE} opacity={0.35} />
      <path d="M100 18 L100 156 M44 78 L156 78" stroke={INK} strokeWidth={4} />
      <path d="M100 16 L158 78 L100 158 L42 78 Z" fill="none" {...o} />
    </>
  );
}

function Drum() {
  return (
    <>
      <path d="M38 78 L38 146 C38 168 162 168 162 146 L162 78 Z" fill="#e8423f" {...o} />
      <path
        d="M40 92 L60 146 L80 94 L100 150 L120 94 L140 146 L160 92"
        fill="none"
        stroke={WHITE}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d="M38 142 C38 164 162 164 162 142" fill="none" stroke="#ffd23f" strokeWidth={8} />
      <ellipse cx="100" cy="78" rx="62" ry="18" fill="#fff8ec" {...o} />
      <path d="M58 26 L94 66" stroke={INK} strokeWidth={15} strokeLinecap="round" />
      <path d="M58 26 L94 66" stroke="#d29b62" strokeWidth={6} strokeLinecap="round" />
      <path d="M144 22 L112 64" stroke={INK} strokeWidth={15} strokeLinecap="round" />
      <path d="M144 22 L112 64" stroke="#d29b62" strokeWidth={6} strokeLinecap="round" />
      <circle cx="56" cy="24" r="9" fill="#fff8ec" {...o4} />
      <circle cx="146" cy="20" r="9" fill="#fff8ec" {...o4} />
    </>
  );
}

function Robot() {
  const metal = '#cfd8e3';
  const dark = '#a3b2c6';
  return (
    <>
      <path d="M100 30 L100 50" stroke={INK} strokeWidth={6} />
      <circle cx="100" cy="24" r="9" fill="#ff6b6b" {...o4} />
      <rect x="40" y="114" width="16" height="44" rx="8" fill={dark} {...o4} />
      <rect x="144" y="114" width="16" height="44" rx="8" fill={dark} {...o4} />
      <rect x="70" y="164" width="22" height="22" rx="5" fill={dark} {...o4} />
      <rect x="108" y="164" width="22" height="22" rx="5" fill={dark} {...o4} />
      <rect x="54" y="106" width="92" height="64" rx="12" fill={dark} {...o} />
      <rect x="70" y="118" width="60" height="38" rx="8" fill={metal} {...o4} />
      <circle cx="86" cy="137" r="7" fill="#ffd23f" {...o4} strokeWidth={3} />
      <circle cx="114" cy="137" r="7" fill="#35d0a5" {...o4} strokeWidth={3} />
      <rect x="88" y="96" width="24" height="14" fill={dark} {...o4} />
      <rect x="60" y="48" width="80" height="54" rx="12" fill={metal} {...o} />
      <rect x="74" y="62" width="18" height="16" rx="4" fill="#35d0a5" {...o4} />
      <rect x="108" y="62" width="18" height="16" rx="4" fill="#35d0a5" {...o4} />
      <path d="M82 90 L118 90" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <rect x="52" y="64" width="10" height="20" rx="4" fill="#ff6b6b" {...o4} strokeWidth={3} />
      <rect x="138" y="64" width="10" height="20" rx="4" fill="#ff6b6b" {...o4} strokeWidth={3} />
    </>
  );
}

function Balloon({ color = '#e8423f' }: { color?: string }) {
  return (
    <>
      <path
        d="M100 152 C90 166 112 176 100 194"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M100 16 C140 16 160 50 158 84 C156 118 126 146 100 150 C74 146 44 118 42 84 C40 50 60 16 100 16 Z"
        fill={color}
        {...o}
      />
      <path d="M92 160 L100 148 L108 160 Z" fill={color} {...o4} />
      <ellipse
        cx="76"
        cy="56"
        rx="8"
        ry="17"
        fill={WHITE}
        opacity={0.55}
        transform="rotate(22 76 56)"
      />
    </>
  );
}

function Book() {
  return (
    <>
      <path d="M16 60 L100 74 L184 60 L184 160 L100 174 L16 160 Z" fill="#3a9fe0" {...o} />
      <path d="M28 50 C56 44 82 50 100 64 L100 162 C82 150 56 146 28 152 Z" fill={WHITE} {...o} />
      <path
        d="M172 50 C144 44 118 50 100 64 L100 162 C118 150 144 146 172 152 Z"
        fill={WHITE}
        {...o}
      />
      <path
        d="M42 72 C56 70 72 72 86 78 M42 92 C56 90 72 92 86 98 M42 112 C56 110 72 112 86 118 M114 78 C128 72 144 70 158 72 M114 98 C128 92 144 90 158 92 M114 118 C128 112 144 110 158 112"
        fill="none"
        stroke="#c4cfe0"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </>
  );
}

// ---- Things that go ---------------------------------------------------------------------

function Wheel({ x, y, r, hub = '#cfd8e3' }: { x: number; y: number; r: number; hub?: string }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={INK} stroke={INK} strokeWidth={4} />
      <circle cx={x} cy={y} r={r * 0.42} fill={hub} />
    </>
  );
}

function Car({ color = '#e8423f' }: { color?: string }) {
  return (
    <>
      <path
        d="M20 130 C20 114 28 106 44 104 L64 102 L84 70 C88 64 94 62 102 62 L134 62 C142 62 148 66 152 72 L170 102 C182 104 188 112 188 126 L188 136 C188 142 184 146 178 146 L26 146 C22 146 20 142 20 136 Z"
        fill={color}
        {...o}
      />
      <path d="M90 74 C92 70 96 68 100 68 L114 68 L114 102 L74 102 Z" fill={GLASS} {...o4} />
      <path d="M122 68 L134 68 C138 68 142 70 144 74 L160 102 L122 102 Z" fill={GLASS} {...o4} />
      <path d="M118 104 L118 140" stroke={INK} strokeWidth={4} opacity={0.5} />
      <path d="M128 114 L138 114" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx="182" cy="118" r="5" fill="#ffd23f" {...o4} strokeWidth={2.5} />
      <Wheel x={58} y={148} r={21} />
      <Wheel x={150} y={148} r={21} />
    </>
  );
}

function Bus() {
  return (
    <>
      <rect x="12" y="54" width="176" height="98" rx="16" fill="#ffb627" {...o} />
      {[26, 60, 94, 128].map((x) => (
        <rect key={x} x={x} y={70} width={26} height={32} rx={5} fill={GLASS} {...o4} />
      ))}
      <path d="M160 70 L174 70 C178 70 182 74 182 80 L182 104 L160 104 Z" fill={GLASS} {...o4} />
      <rect x="12" y="114" width="176" height="10" fill="#ff6b6b" />
      <rect x="132" y="108" width="22" height="40" rx="3" fill="#ffd77a" {...o4} />
      <path d="M12 114 L188 114 M12 124 L188 124" stroke={INK} strokeWidth={3} />
      <Wheel x={50} y={152} r={18} />
      <Wheel x={156} y={152} r={18} />
    </>
  );
}

function Train() {
  return (
    <>
      <path d="M136 86 L136 52 L128 42 L164 42 L156 52 L156 86 Z" fill={INK} />
      <path d="M100 86 C100 70 122 70 122 86 Z" fill="#ffd23f" {...o4} />
      <rect x="70" y="84" width="102" height="58" rx="10" fill="#3fb54a" {...o} />
      <path d="M100 86 L100 140 M136 86 L136 140" stroke={INK} strokeWidth={4} opacity={0.4} />
      <rect x="18" y="58" width="58" height="84" rx="6" fill="#e8423f" {...o} />
      <rect x="12" y="46" width="70" height="16" rx="5" fill={INK} />
      <rect x="30" y="72" width="34" height="30" rx="4" fill={GLASS} {...o4} />
      <path d="M172 126 L190 148 L172 148 Z" fill={INK} />
      <rect x="16" y="138" width="160" height="12" rx="3" fill={INK} />
      <Wheel x={50} y={158} r={21} hub="#ffd23f" />
      <Wheel x={112} y={162} r={16} hub="#ffd23f" />
      <Wheel x={150} y={162} r={16} hub="#ffd23f" />
      <path d="M50 158 L150 162" stroke="#cfd8e3" strokeWidth={6} strokeLinecap="round" />
    </>
  );
}

function Plane() {
  return (
    <>
      <path d="M28 90 L18 44 L44 44 L68 90 Z" fill="#3a9fe0" {...o} />
      <path d="M96 90 L124 90 L104 52 L84 52 Z" fill="#2a6fb0" {...o} />
      <path
        d="M18 110 C18 94 34 88 50 88 L150 88 C172 88 188 98 192 108 C188 118 172 126 150 126 L42 126 C28 126 18 120 18 110 Z"
        fill={WHITE}
        {...o}
      />
      <path d="M24 114 L186 114" stroke="#ff6b6b" strokeWidth={6} />
      {[66, 86, 106, 126, 146].map((x) => (
        <circle key={x} cx={x} cy={102} r={5.5} fill={GLASS} stroke={INK} strokeWidth={3} />
      ))}
      <path d="M164 96 C172 96 180 100 184 106 L164 106 Z" fill={GLASS} {...o4} strokeWidth={3} />
      <path d="M86 112 L130 112 L102 164 L76 164 Z" fill="#3a9fe0" {...o} />
    </>
  );
}

function Boat({ color = '#e8423f' }: { color?: string }) {
  return (
    <>
      <path d="M100 24 L100 132" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d="M100 22 L120 29 L100 36 Z" fill={color} {...o4} strokeWidth={3} />
      <path d="M108 32 L166 118 L108 118 Z" fill={WHITE} {...o} />
      <path d="M92 50 L92 118 L50 118 Z" fill={WHITE} {...o} />
      <path d="M26 126 L174 126 L152 162 L48 162 Z" fill={color} {...o} />
      <path
        d="M8 172 C26 162 44 182 62 172 C80 162 98 182 116 172 C134 162 152 182 170 172 C178 168 186 168 192 172"
        fill="none"
        stroke="#3a9fe0"
        strokeWidth={7}
        strokeLinecap="round"
      />
    </>
  );
}

function Bike() {
  const frame = '#e8423f';
  const tube = 'M52 130 L86 80 L138 80 L148 130 M86 80 L104 130 L52 130 M104 130 L138 80';
  return (
    <>
      {[52, 148].map((x) => (
        <g key={x}>
          <circle cx={x} cy={130} r={34} fill="none" stroke={INK} strokeWidth={10} />
          <circle cx={x} cy={130} r={27} fill="none" stroke="#9aa6b8" strokeWidth={3} />
          <path
            d={`M${x - 26} 130 L${x + 26} 130 M${x} 104 L${x} 156`}
            stroke="#9aa6b8"
            strokeWidth={3}
          />
          <circle cx={x} cy={130} r={5} fill={INK} />
        </g>
      ))}
      <path
        d={tube}
        fill="none"
        stroke={INK}
        strokeWidth={14}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={tube}
        fill="none"
        stroke={frame}
        strokeWidth={6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M86 80 L82 64" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d="M68 62 L96 62" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path
        d="M138 80 L142 56 L160 52"
        fill="none"
        stroke={INK}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="104" cy="130" r="9" fill="#cfd8e3" stroke={INK} strokeWidth={4} />
    </>
  );
}

function Tractor() {
  const body = '#3fb54a';
  return (
    <>
      <rect x="150" y="60" width="11" height="36" rx="3" fill={INK} />
      <rect x="86" y="94" width="90" height="44" rx="8" fill={body} {...o} />
      <path
        d="M100 94 L100 138 M160 104 L172 104 M160 116 L172 116"
        stroke={INK}
        strokeWidth={4}
        opacity={0.45}
      />
      <rect x="36" y="62" width="62" height="76" rx="6" fill={body} {...o} />
      <rect x="30" y="50" width="74" height="15" rx="5" fill="#ffd23f" {...o4} />
      <rect x="48" y="74" width="38" height="34" rx="4" fill={GLASS} {...o4} />
      <circle cx="66" cy="146" r="40" fill={INK} />
      {Array.from({ length: 10 }, (_, i) => (
        <rect
          key={i}
          x={62}
          y={102}
          width={8}
          height={10}
          rx={2}
          fill={INK}
          transform={`rotate(${i * 36} 66 146)`}
        />
      ))}
      <circle cx="66" cy="146" r="17" fill="#ffd23f" stroke={INK} strokeWidth={4} />
      <Wheel x={156} y={160} r={24} hub="#ffd23f" />
    </>
  );
}

function Rocket() {
  return (
    <>
      <path d="M84 154 C84 174 100 192 100 192 C100 192 116 174 116 154 Z" fill="#ffb627" {...o4} />
      <path d="M92 156 C92 168 100 178 100 178 C100 178 108 168 108 156 Z" fill="#ff6b6b" />
      <path d="M74 118 L46 158 L78 152 Z" fill="#e8423f" {...o} />
      <path d="M126 118 L154 158 L122 152 Z" fill="#e8423f" {...o} />
      <path d="M100 12 C128 36 134 82 128 154 L72 154 C66 82 72 36 100 12 Z" fill={WHITE} {...o} />
      <path d="M100 12 C112 22 120 36 125 52 L75 52 C80 36 88 22 100 12 Z" fill="#e8423f" {...o} />
      <circle cx="100" cy="90" r="17" fill="#74cdf5" {...o} />
      <path
        d="M92 84 C94 80 98 78 102 78"
        fill="none"
        stroke={WHITE}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <rect x="76" y="146" width="48" height="12" rx="4" fill="#cfd8e3" {...o4} />
    </>
  );
}

// ---- Zoo --------------------------------------------------------------------------------

function Lion() {
  const mane = Array.from({ length: 12 }, (_, i): [number, number, number] => {
    const a = (i / 12) * Math.PI * 2;
    return [100 + Math.cos(a) * 60, 102 + Math.sin(a) * 58, 27];
  });
  return (
    <>
      <Blob fill="#c8702a" circles={[...mane, [100, 102, 60]]} />
      <circle cx="64" cy="62" r="14" fill="#f6b74c" {...o4} />
      <circle cx="136" cy="62" r="14" fill="#f6b74c" {...o4} />
      <circle cx="100" cy="106" r="50" fill="#f6b74c" {...o} />
      <ellipse cx="100" cy="128" rx="27" ry="19" fill="#fff1d6" {...o4} />
      <path d="M89 114 L111 114 L100 125 Z" fill="#7a4a2a" {...o4} strokeWidth={3} />
      <path
        d="M100 125 L100 132 M100 132 Q93 140 86 135 M100 132 Q107 140 114 135"
        fill="none"
        {...o4}
        strokeWidth={3.5}
      />
      <Eye x={82} y={98} r={6.5} />
      <Eye x={118} y={98} r={6.5} />
      <path
        d="M72 84 L90 88 M128 84 L110 88"
        stroke="#b5651f"
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  );
}

function Tiger() {
  const fur = '#ff9a2e';
  return (
    <>
      <circle cx="52" cy="52" r="20" fill={fur} {...o} />
      <circle cx="148" cy="52" r="20" fill={fur} {...o} />
      <circle cx="52" cy="52" r="9" fill={WHITE} />
      <circle cx="148" cy="52" r="9" fill={WHITE} />
      <ellipse cx="100" cy="102" rx="68" ry="60" fill={fur} {...o} />
      <path
        d="M52 122 C58 100 84 100 100 112 C116 100 142 100 148 122 C142 150 58 150 52 122 Z"
        fill={WHITE}
        {...o4}
      />
      <path
        d="M100 44 L100 66 M82 48 L88 66 M118 48 L112 66 M34 92 L54 98 M32 112 L52 112 M166 92 L146 98 M168 112 L148 112"
        stroke={INK}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path d="M90 112 L110 112 L100 122 Z" fill="#ff7b8a" {...o4} strokeWidth={3} />
      <path
        d="M100 122 L100 130 M100 130 Q93 138 86 133 M100 130 Q107 138 114 133"
        fill="none"
        {...o4}
        strokeWidth={3.5}
      />
      <Eye x={80} y={90} r={7} />
      <Eye x={120} y={90} r={7} />
    </>
  );
}

function Elephant() {
  const grey = '#a3aec0';
  return (
    <>
      <path
        d="M170 104 C180 112 182 124 178 132"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {[70, 92, 126, 148].map((x) => (
        <rect key={x} x={x} y={124} width={22} height={54} rx={8} fill={grey} {...o} />
      ))}
      <ellipse cx="116" cy="106" rx="62" ry="46" fill={grey} {...o} />
      <Tube d="M34 102 C20 124 18 150 32 164 C38 170 46 166 44 158" color={grey} width={17} />
      <circle cx="62" cy="90" r="40" fill={grey} {...o} />
      <path d="M72 58 C108 50 116 108 86 126 C70 130 60 112 62 94 Z" fill="#c3cad8" {...o} />
      <path
        d="M40 116 C34 126 28 128 20 128"
        fill="none"
        stroke={INK}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d="M40 116 C34 126 28 128 21 128"
        fill="none"
        stroke={WHITE}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Eye x={48} y={82} r={5.5} />
    </>
  );
}

function Monkey() {
  const fur = '#9a6034';
  const face = '#f3c99a';
  return (
    <>
      <Tube d="M130 168 C162 170 172 138 152 128 C140 122 134 136 144 140" color={fur} width={9} />
      <ellipse cx="100" cy="160" rx="34" ry="30" fill={fur} {...o} />
      <ellipse cx="100" cy="166" rx="18" ry="18" fill={face} {...o4} />
      <circle cx="42" cy="82" r="22" fill={fur} {...o} />
      <circle cx="158" cy="82" r="22" fill={fur} {...o} />
      <circle cx="42" cy="82" r="11" fill={face} />
      <circle cx="158" cy="82" r="11" fill={face} />
      <circle cx="100" cy="80" r="54" fill={fur} {...o} />
      <path
        d="M100 64 C84 44 54 54 58 84 C60 112 80 128 100 128 C120 128 140 112 142 84 C146 54 116 44 100 64 Z"
        fill={face}
        {...o4}
      />
      <Eye x={84} y={78} r={6.5} />
      <Eye x={116} y={78} r={6.5} />
      <circle cx="94" cy="96" r="2.8" fill={INK} />
      <circle cx="106" cy="96" r="2.8" fill={INK} />
      <path d="M80 106 Q100 122 120 106" fill="none" {...o4} />
    </>
  );
}

function Giraffe() {
  const coat = '#ffcf4d';
  const spot = '#c97b2f';
  return (
    <>
      <path
        d="M164 104 C172 116 174 128 170 138"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx="170" cy="140" r="5" fill={INK} />
      {[84, 102, 136, 152].map((x) => (
        <g key={x}>
          <rect x={x} y={118} width={14} height={66} rx={6} fill={coat} {...o4} />
          <rect x={x} y={176} width={14} height={10} rx={3} fill={INK} />
        </g>
      ))}
      <path
        d="M76 104 C76 90 92 86 108 88 L144 88 C160 88 168 100 166 112 C164 126 152 130 138 130 L92 130 C80 130 76 118 76 104 Z"
        fill={coat}
        {...o}
      />
      <path d="M80 106 L58 44 L82 38 L102 100 Z" fill={coat} {...o} />
      <path d="M50 22 L48 10 M66 20 L68 8" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx="48" cy="9" r="5" fill={spot} {...o4} strokeWidth={3} />
      <circle cx="68" cy="7" r="5" fill={spot} {...o4} strokeWidth={3} />
      <path
        d="M40 38 C34 30 40 20 54 20 C68 20 82 26 84 36 C86 46 76 50 64 50 L46 50 C38 50 36 44 40 38 Z"
        fill={coat}
        {...o}
      />
      <path d="M78 24 L92 18 L88 32 Z" fill={coat} {...o4} strokeWidth={3} />
      <Eye x={64} y={33} r={4.5} />
      <circle cx="42" cy="42" r="2.5" fill={INK} />
      {[
        [70, 66, 7],
        [80, 86, 6],
        [100, 104, 8],
        [124, 98, 9],
        [148, 104, 7],
        [116, 120, 6],
        [62, 50, 4],
      ].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={spot} />
      ))}
    </>
  );
}

function Bear() {
  const fur = '#8a5a32';
  return (
    <>
      {[62, 88, 128, 150].map((x) => (
        <rect key={x} x={x} y={126} width={24} height={52} rx={10} fill={fur} {...o} />
      ))}
      <path
        d="M42 112 C42 74 80 58 118 60 C152 62 174 82 174 114 C174 140 158 150 138 150 L70 150 C52 150 42 134 42 112 Z"
        fill={fur}
        {...o}
      />
      <circle cx="54" cy="64" r="11" fill={fur} {...o4} />
      <circle cx="54" cy="96" r="32" fill={fur} {...o} />
      <ellipse cx="28" cy="106" rx="17" ry="13" fill="#c49a6c" {...o4} />
      <ellipse cx="16" cy="102" rx="6" ry="5" fill={INK} />
      <Eye x={50} y={86} r={5} />
    </>
  );
}

function Crocodile() {
  const skin = '#4cb050';
  const belly = '#b6e388';
  return (
    <>
      {[60, 84, 130, 152].map((x) => (
        <path
          key={x}
          d={`M${x} 120 L${x - 6} 146 L${x + 16} 146 L${x + 14} 120 Z`}
          fill={skin}
          {...o4}
        />
      ))}
      <path
        d="M118 84 L126 72 L134 84 M138 84 L146 72 L154 84 M98 84 L106 72 L114 84"
        fill={skin}
        {...o4}
      />
      <path
        d="M10 106 C12 96 26 92 44 92 L64 90 C70 80 84 78 92 86 L150 86 C170 86 184 96 196 112 C178 108 164 116 148 124 L64 126 L44 126 C26 126 10 118 10 106 Z"
        fill={skin}
        {...o}
      />
      <path d="M64 124 L150 124 C140 132 74 134 64 124 Z" fill={belly} {...o4} />
      <path d="M16 112 L60 112" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path
        d="M22 112 L26 118 L30 112 M38 112 L42 118 L46 112 M54 112 L58 118 L60 112"
        fill={WHITE}
        stroke={INK}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx="78" cy="84" r="10" fill={skin} {...o4} />
      <Eye x={79} y={84} r={4.5} />
      <circle cx="20" cy="98" r="2.5" fill={INK} />
    </>
  );
}

// ---- Sky and nature ---------------------------------------------------------------------

function Sun() {
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d="M100 12 L111 42 L89 42 Z"
          fill="#ffb627"
          {...o4}
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}
      <circle cx="100" cy="100" r="50" fill="#ffd23f" {...o} />
      <path
        d="M72 82 C76 72 84 66 94 64"
        fill="none"
        stroke={WHITE}
        strokeWidth={7}
        strokeLinecap="round"
        opacity={0.6}
      />
    </>
  );
}

function Moon() {
  return (
    <>
      <path
        d="M122 22 C80 30 54 68 58 110 C62 152 100 180 142 174 C108 162 88 130 90 100 C92 64 108 38 122 22 Z"
        fill="#ffe27a"
        {...o}
      />
      <circle cx="82" cy="104" r="7" fill="#f2cf54" />
      <circle cx="96" cy="146" r="9" fill="#f2cf54" />
      <circle cx="86" cy="70" r="5" fill="#f2cf54" />
    </>
  );
}

const STAR = 'M100 14 L124 72 L186 76 L138 116 L152 178 L100 144 L48 178 L62 116 L14 76 L76 72 Z';

function Star() {
  return (
    <>
      <path d={STAR} fill="#ffd23f" {...o} strokeWidth={7} />
      <path d="M78 88 L92 82" stroke={WHITE} strokeWidth={7} strokeLinecap="round" opacity={0.6} />
    </>
  );
}

function Cloud() {
  return (
    <>
      <Blob
        fill="#f2faff"
        circles={[
          [62, 116, 34],
          [98, 92, 44],
          [140, 108, 36],
          [86, 134, 28],
          [122, 134, 28],
        ]}
      />
      <path
        d="M48 140 C70 152 130 152 156 138"
        fill="none"
        stroke="#cfe6f7"
        strokeWidth={8}
        strokeLinecap="round"
      />
    </>
  );
}

function Rainbow() {
  const bands = ['#e8423f', '#ff8a1f', '#ffd23f', '#4cb050', '#2f80e4', '#8e57d9'];
  const outer = 86;
  const width = 11;
  return (
    <>
      <path
        d={`M${100 - outer} 158 A${outer} ${outer} 0 0 1 ${100 + outer} 158 L${100 + outer - bands.length * width} 158 A${outer - bands.length * width} ${outer - bands.length * width} 0 0 0 ${100 - outer + bands.length * width} 158 Z`}
        fill={INK}
        stroke={INK}
        strokeWidth={12}
        strokeLinejoin="round"
      />
      {bands.map((color, i) => {
        const r = outer - i * width - width / 2;
        return (
          <path
            key={color}
            d={`M${100 - r} 158 A${r} ${r} 0 0 1 ${100 + r} 158`}
            fill="none"
            stroke={color}
            strokeWidth={width}
          />
        );
      })}
    </>
  );
}

function Tree() {
  return (
    <>
      <path d="M88 118 L86 180 L114 180 L112 118 Z" fill="#9a5b2e" {...o} />
      <Blob
        fill={GREEN}
        circles={[
          [100, 66, 46],
          [62, 96, 34],
          [138, 96, 34],
          [100, 112, 34],
        ]}
      />
      <circle cx="84" cy="56" r="12" fill="#7ccf5a" />
      <circle cx="66" cy="92" r="8" fill="#7ccf5a" />
    </>
  );
}

function Flower() {
  const petals = Array.from({ length: 6 }, (_, i): [number, number, number] => {
    const a = (i / 6) * Math.PI * 2;
    return [100 + Math.cos(a) * 32, 72 + Math.sin(a) * 32, 23];
  });
  return (
    <>
      <Tube d="M100 104 L100 186" color={GREEN} width={7} />
      <path d="M100 160 C82 138 60 146 54 156 C68 170 88 170 100 160 Z" fill={GREEN} {...o4} />
      <path d="M100 146 C118 124 140 132 146 142 C132 156 112 156 100 146 Z" fill={GREEN} {...o4} />
      <Blob fill="#ff86bf" circles={petals} />
      <circle cx="100" cy="72" r="21" fill="#ffd23f" {...o} />
    </>
  );
}

function Snowman() {
  return (
    <>
      <ellipse cx="100" cy="180" rx="78" ry="12" fill="#dff1fb" />
      <path
        d="M56 120 L28 96 M36 104 L26 108 M144 120 L172 96 M164 104 L174 108"
        stroke="#7a4a2a"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <circle cx="100" cy="138" r="46" fill={WHITE} {...o} />
      <circle cx="100" cy="74" r="32" fill={WHITE} {...o} />
      <path
        d="M68 100 C88 110 112 110 132 100 L134 114 C112 124 88 124 66 114 Z"
        fill="#e8423f"
        {...o4}
      />
      <path d="M116 112 L122 140 L108 140 L104 114 Z" fill="#e8423f" {...o4} />
      <rect x="76" y="26" width="48" height="28" rx="4" fill={INK} />
      <rect x="64" y="50" width="72" height="9" rx="4" fill={INK} />
      <rect x="76" y="40" width="48" height="7" fill="#e8423f" />
      <circle cx="88" cy="70" r="4.5" fill={INK} />
      <circle cx="112" cy="70" r="4.5" fill={INK} />
      <path
        d="M100 78 L124 84 L100 88 Z"
        fill="#ff8a1f"
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx="100" cy="132" r="4.5" fill={INK} />
      <circle cx="100" cy="150" r="4.5" fill={INK} />
    </>
  );
}

/** The pictures of the words drawn as things, by word id. */
export const ART: Readonly<Record<string, (props: { color?: string }) => ReactNode>> = {
  cat: Cat,
  dog: Dog,
  fish: Fish,
  duck: Duck,
  cow: Cow,
  pig: Pig,
  horse: Horse,
  sheep: Sheep,
  apple: Apple,
  banana: Banana,
  pizza: Pizza,
  cake: Cake,
  egg: Egg,
  milk: Milk,
  cheese: Cheese,
  carrot: Carrot,
  ball: Ball,
  teddy: Teddy,
  doll: Doll,
  kite: Kite,
  drum: Drum,
  robot: Robot,
  balloon: Balloon,
  book: Book,
  car: Car,
  bus: Bus,
  train: Train,
  plane: Plane,
  boat: Boat,
  bike: Bike,
  tractor: Tractor,
  rocket: Rocket,
  lion: Lion,
  tiger: Tiger,
  elephant: Elephant,
  monkey: Monkey,
  giraffe: Giraffe,
  zebra: Zebra,
  bear: Bear,
  crocodile: Crocodile,
  sun: Sun,
  moon: Moon,
  star: Star,
  cloud: Cloud,
  rainbow: Rainbow,
  tree: Tree,
  flower: Flower,
  snowman: Snowman,
};

/** A color word's card: a paint splash in that color. */
export function Splash({ hex }: { hex: string }) {
  const light = hex.toLowerCase() === WHITE;
  return (
    <>
      <path
        d="M100 26 C114 26 116 44 128 46 C140 48 148 32 162 40 C174 50 162 66 168 76 C174 88 192 88 192 102 C192 118 172 118 168 128 C164 140 180 152 168 164 C156 174 144 160 132 164 C120 168 118 188 100 188 C84 188 84 168 72 164 C60 160 48 176 36 164 C24 152 38 142 34 130 C30 118 10 116 10 102 C10 86 30 86 34 76 C38 64 26 48 38 40 C52 30 62 46 74 46 C86 44 86 26 100 26 Z"
        fill={hex}
        {...o}
      />
      {light && (
        <path
          d="M52 130 C64 150 98 162 132 150 C146 144 156 132 160 120"
          fill="none"
          stroke="#e4e9f1"
          strokeWidth={14}
          strokeLinecap="round"
        />
      )}
      <circle cx="24" cy="30" r="9" fill={hex} {...o4} />
      <circle cx="180" cy="178" r="10" fill={hex} {...o4} />
      <circle cx="182" cy="26" r="6" fill={hex} {...o4} />
      <ellipse
        cx="72"
        cy="74"
        rx="16"
        ry="9"
        fill={WHITE}
        opacity={light ? 0.9 : 0.35}
        transform="rotate(-30 72 74)"
      />
    </>
  );
}

/** Dots of a die, centered on a 112-px face at (44, 18). */
const PIPS: Record<number, [number, number][]> = {
  1: [[100, 74]],
  2: [
    [72, 46],
    [128, 102],
  ],
  3: [
    [72, 46],
    [100, 74],
    [128, 102],
  ],
  4: [
    [72, 46],
    [128, 46],
    [72, 102],
    [128, 102],
  ],
  5: [
    [72, 46],
    [128, 46],
    [100, 74],
    [72, 102],
    [128, 102],
  ],
};

/** Numerals 1–5 as strokes (no text on the child's screens), about 34 × 50 at (100, 163). */
const NUMERALS: Record<number, string> = {
  1: 'M90 148 L104 138 L104 188',
  2: 'M86 150 C86 136 116 134 117 150 C118 162 100 172 86 188 L119 188',
  3: 'M86 143 C96 132 118 136 116 150 C114 160 104 162 98 162 C110 162 120 167 118 178 C116 192 92 194 84 184',
  4: 'M108 188 L108 138 L82 174 L120 174',
  5: 'M116 138 L90 138 L88 160 C96 154 119 154 119 172 C119 191 94 194 84 184',
};

/** A number word's card: dots in a dice pattern, with the numeral underneath. */
export function Dots({ n }: { n: number }) {
  return (
    <>
      <rect x="44" y="18" width="112" height="112" rx="24" fill="#fff8ec" {...o} />
      {(PIPS[n] ?? []).map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={11}
          fill="#1fa3a3"
          stroke={INK}
          strokeWidth={3}
        />
      ))}
      <path
        d={NUMERALS[n] ?? ''}
        fill="none"
        stroke={INK}
        strokeWidth={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

/** Where n copies of a thing go on a card (a dice pattern), and how big they are. */
const PATTERNS: Record<number, { at: [number, number][]; scale: number }> = {
  1: { at: [[100, 100]], scale: 0.74 },
  2: {
    at: [
      [62, 62],
      [138, 138],
    ],
    scale: 0.5,
  },
  3: {
    at: [
      [44, 44],
      [100, 100],
      [156, 156],
    ],
    scale: 0.37,
  },
  4: {
    at: [
      [56, 56],
      [144, 56],
      [56, 144],
      [144, 144],
    ],
    scale: 0.44,
  },
  5: {
    at: [
      [50, 50],
      [150, 50],
      [100, 100],
      [50, 150],
      [150, 150],
    ],
    scale: 0.38,
  },
};

/** One to five of a thing, in a dice pattern. */
export function Counted({ thing, n }: { thing: string; n: number }) {
  const Art = ART[thing];
  const group = PATTERNS[n];
  if (!Art || !group) return null;
  return (
    <>
      {group.at.map(([x, y]) => (
        <g
          key={`${x}-${y}`}
          transform={`translate(${x - 100 * group.scale} ${y - 100 * group.scale}) scale(${group.scale})`}
        >
          <Art />
        </g>
      ))}
    </>
  );
}
