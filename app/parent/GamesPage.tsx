import { pictureUrl, updateSlotIds, usePictureLibrary, useSlotIds } from '@kit/pictures';
import { useProgress, type GameModule, type PictureSlot } from '@kit';
import { findGame, games } from '../games';
import { strings } from '../strings';

const t = strings.games;

/** Every game with its level, or one game's levels and picture slots. */
export function GamesPage({ gameId }: { gameId?: string }) {
  const game = gameId ? findGame(gameId) : undefined;
  if (game) return <GameDetail game={game} />;
  return (
    <section className="card">
      <h2>{t.title}</h2>
      <p className="muted">{t.help}</p>
      <ul className="game-list">
        {games.map((g) => (
          <li key={g.id}>
            <GameRow game={g} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function GameRow({ game }: { game: GameModule }) {
  const { level } = useProgress(game.id, game.levels.length);
  const { Tile } = game;
  return (
    <a className="game-row" href={`#/parent/games/${game.id}`} aria-label={t.open(game.title)}>
      <span className="game-row__tile" aria-hidden="true">
        <Tile />
      </span>
      <span className="game-row__text">
        <strong>{game.title}</strong>
        <span className="muted">
          {t.levelSummary(level, game.levels.length)}: {game.levels[level - 1]}
        </span>
      </span>
      <span className="game-row__chevron" aria-hidden="true">
        ›
      </span>
    </a>
  );
}

function GameDetail({ game }: { game: GameModule }) {
  const { level, setLevel } = useProgress(game.id, game.levels.length);
  return (
    <>
      <a className="back-link" href="#/parent/games">
        ‹ {t.back}
      </a>
      <section className="card">
        <h2>{game.title}</h2>
        {game.howToPlay && game.howToPlay.length > 0 && (
          <>
            <h3 id="how-to-play">{t.howToPlay}</h3>
            <ul className="how-to" aria-labelledby="how-to-play">
              {game.howToPlay.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        <p className="muted">{t.everyGame}</p>
      </section>
      <section className="card">
        <h3>{t.levelTitle}</h3>
        <ol className="levels">
          {game.levels.map((label, index) => {
            const current = level === index + 1;
            return (
              <li key={label}>
                <button
                  type="button"
                  className="level"
                  aria-pressed={current}
                  onClick={() => setLevel(index + 1)}
                >
                  <span className="level__number">{index + 1}</span>
                  <span className="level__label">{label}</span>
                  {current && <span className="level__badge">{t.levelCurrent}</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <button type="button" className="button" onClick={() => setLevel(1)}>
          {t.reset}
        </button>
      </section>
      {game.pictureSlots?.map((slot) => (
        <SlotEditor key={slot.id} gameId={game.id} slot={slot} />
      ))}
    </>
  );
}

/** Choose photos from My Pictures for one slot, reorder them, or clear the slot. */
function SlotEditor({ gameId, slot }: { gameId: string; slot: PictureSlot }) {
  const library = usePictureLibrary();
  const stored = useSlotIds(gameId, slot.id);
  const byId = new Map(library.map((picture) => [picture.id, picture]));
  const chosen = stored.filter((id) => byId.has(id));
  // Every change starts from the latest stored ids, so quick taps never undo each other.
  const change = (edit: (ids: string[]) => string[]) =>
    void updateSlotIds(gameId, slot.id, (current) => edit(current.filter((id) => byId.has(id))));

  const toggle = (id: string) =>
    change((ids) =>
      ids.includes(id)
        ? ids.filter((other) => other !== id)
        : ids.length < slot.max
          ? [...ids, id]
          : ids,
    );

  const move = (index: number, delta: number) =>
    change((ids) => {
      const target = index + delta;
      if (target < 0 || target >= ids.length) return ids;
      const next = ids.slice();
      [next[index], next[target]] = [next[target] as string, next[index] as string];
      return next;
    });

  return (
    <section className="card" aria-labelledby={`slot-${slot.id}`}>
      <h3 id={`slot-${slot.id}`}>
        {t.slotsTitle}: {slot.label}
      </h3>
      <p className="muted">{t.slotHelp(slot.max)}</p>
      {chosen.length === 0 ? (
        <p className="muted">{t.slotEmpty}</p>
      ) : (
        <>
          <ol className="slot-row" aria-label={t.chosen}>
            {chosen.map((id, index) => {
              const picture = byId.get(id);
              if (!picture) return null;
              return (
                <li key={id} className="slot-row__item">
                  <img src={pictureUrl(picture)} alt="" draggable={false} />
                  <span className="slot-row__number">{index + 1}</span>
                  <span className="slot-row__actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={t.moveEarlier}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={t.removeFromSlot}
                      onClick={() => toggle(id)}
                    >
                      ×
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={t.moveLater}
                      disabled={index === chosen.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      ›
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
          <button type="button" className="button" onClick={() => change(() => [])}>
            {t.clear}
          </button>
        </>
      )}
      {library.length === 0 ? (
        <p className="muted">
          {t.noPictures} <a href="#/parent/pictures">{t.goToPictures}</a>
        </p>
      ) : (
        <>
          <p className="muted">{chosen.length >= slot.max ? t.slotFull(slot.max) : t.choose}</p>
          <ul className="picture-grid picture-grid--small">
            {library.map((picture, index) => {
              const position = chosen.indexOf(picture.id);
              return (
                <li key={picture.id}>
                  <button
                    type="button"
                    className="pick"
                    aria-pressed={position >= 0}
                    aria-label={strings.pictures.picture(index + 1)}
                    disabled={position < 0 && chosen.length >= slot.max}
                    onClick={() => toggle(picture.id)}
                  >
                    <img src={pictureUrl(picture)} alt="" draggable={false} />
                    {position >= 0 && <span className="pick__badge">{position + 1}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
