import { HoldButton } from '@kit/HoldButton';
import { theme } from '@kit';
import { GATE_HOLD_MS } from '../gate';
import { strings } from '../strings';

const GEAR =
  'M43.3 20.8 L45 9.3 L55 9.3 L56.7 20.8 L65.9 24.6 L75.2 17.7 L82.3 24.8 L75.4 34.1 L79.2 43.3 L90.7 45 L90.7 55 L79.2 56.7 L75.4 65.9 L82.3 75.2 L75.2 82.3 L65.9 75.4 L56.7 79.2 L55 90.7 L45 90.7 L43.3 79.2 L34.1 75.4 L24.8 82.3 L17.7 75.2 L24.6 65.9 L20.8 56.7 L9.3 55 L9.3 45 L20.8 43.3 L24.6 34.1 L17.7 24.8 L24.8 17.7 L34.1 24.6Z';

/** The small gear in the top-right corner: hold it for 2 seconds to open the parent gate. */
export function GearButton({ onOpen }: { onOpen: () => void }) {
  return (
    <HoldButton
      label={strings.gate.open}
      holdMs={GATE_HOLD_MS}
      size={76}
      ringColor={theme.colors.cloud}
      className="home__gear"
      onComplete={onOpen}
    >
      <path
        d={GEAR}
        fill="#9fb3d9"
        stroke={theme.colors.ink}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle
        cx="50"
        cy="50"
        r="12"
        fill={theme.colors.cloud}
        stroke={theme.colors.ink}
        strokeWidth="5"
      />
    </HoldButton>
  );
}
