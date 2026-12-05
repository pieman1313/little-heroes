import { sfx } from '@kit';
import { updateSettings, useSettings } from '@kit/settings';
import { strings } from '../strings';
import { playMusicTest } from './testSounds';

const t = strings.sound;

function VolumeRow(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  onTest: () => void;
}) {
  const percent = Math.round(props.value * 100);
  return (
    <div className="volume">
      <label className="field field--grow">
        <span className="field__label">
          {props.label} <span className="muted">{percent}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={percent}
          onChange={(event) => props.onChange(Number(event.target.value) / 100)}
        />
      </label>
      <button type="button" className="button" onClick={props.onTest}>
        ▶ {t.test}
      </button>
    </div>
  );
}

/** Master volume and music volume, each with a test sound. */
export function SoundPage() {
  const settings = useSettings();
  return (
    <section className="card">
      <h2>{t.title}</h2>
      <VolumeRow
        label={t.volume}
        value={settings.volume}
        onChange={(volume) => void updateSettings({ volume })}
        onTest={() => sfx.play('chime')}
      />
      <VolumeRow
        label={t.music}
        value={settings.musicVolume}
        onChange={(musicVolume) => void updateSettings({ musicVolume })}
        onTest={playMusicTest}
      />
      <p className="muted">{t.help}</p>
    </section>
  );
}
