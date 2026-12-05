import { updateSettings } from '@kit/settings';
import { addBonusMinutes, resetPlayTimeToday, usePlayTime } from '../playtime';
import { strings } from '../strings';

const t = strings.playtime;
const STEP = 5;
const MIN = 5;
const MAX = 240;
const DEFAULT_MINUTES = 30;
const BONUS = 10;

/** Optional daily play time: when it's used up, the home screen shows a sleeping hero. */
export function PlayTimePage() {
  const { today, dailyMinutes } = usePlayTime();
  const limited = dailyMinutes !== undefined && dailyMinutes > 0;
  const minutes = limited ? dailyMinutes : DEFAULT_MINUTES;
  const used = Math.floor(today.usedMs / 60_000);
  const setMinutes = (value: number) =>
    void updateSettings({ dailyMinutes: Math.min(MAX, Math.max(MIN, value)) });

  return (
    <section className="card">
      <h2>{t.title}</h2>
      <p className="muted">{t.help}</p>
      <label className="toggle">
        <input
          type="checkbox"
          checked={limited}
          onChange={(event) =>
            void updateSettings({ dailyMinutes: event.target.checked ? minutes : undefined })
          }
        />
        <span>{t.limit}</span>
      </label>
      {limited && (
        <>
          <div className="stepper" role="group" aria-label={t.minutes}>
            <span className="field__label">{t.minutes}</span>
            <button
              type="button"
              className="icon-button"
              aria-label={t.less}
              disabled={minutes <= MIN}
              onClick={() => setMinutes(minutes - STEP)}
            >
              −
            </button>
            <output className="stepper__value">{t.minutesValue(minutes)}</output>
            <button
              type="button"
              className="icon-button"
              aria-label={t.more}
              disabled={minutes >= MAX}
              onClick={() => setMinutes(minutes + STEP)}
            >
              +
            </button>
          </div>
          <p>{t.usedToday(used, minutes + today.bonusMinutes)}</p>
          <div className="row">
            <button
              type="button"
              className="button button--primary"
              onClick={() => void addBonusMinutes(BONUS)}
            >
              {t.addTime(BONUS)}
            </button>
            <button type="button" className="button" onClick={() => void resetPlayTimeToday()}>
              {t.resetToday}
            </button>
          </div>
        </>
      )}
      {!limited && <p className="muted">{t.usedTodayNoLimit(used)}</p>}
    </section>
  );
}
