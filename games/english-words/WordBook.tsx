import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { sfx } from '@kit';
import { Sticker, type FamilyPhotos } from './Card';
import { Hero } from './Hero';
import { ArrowIcon, BackIcon, GoldStar } from './hq';
import { layoutBook, type Box, type Layout } from './layout';
import { lineId } from './lines';
import { isKnown, isMet, type WordStates } from './scheduler';
import { loadClips, type Voice } from './voice';
import { FAMILY_SLOTS, GROUPS, WORDS, wordsIn } from './words';

const at = (box: Box): CSSProperties => ({ left: box.x, top: box.y, width: box.w, height: box.h });

export interface WordBookProps {
  layout: Layout;
  words: WordStates;
  photos: FamilyPhotos;
  voice: Voice;
  onBack: () => void;
}

/**
 * Every word he has met, a page per group: a sticker for each word met, a soft outline for
 * the rest, a gold star on the ones he knows. Tapping a sticker makes the hero say it.
 */
export function WordBook({ layout, words, photos, voice, onBack }: WordBookProps) {
  const pages = useMemo(
    () =>
      GROUPS.filter(
        (group) => group.id !== 'family' || FAMILY_SLOTS.some((slot) => photos[slot].length > 0),
      ),
    [photos],
  );
  const [page, setPage] = useState(0);
  const index = Math.min(page, pages.length - 1);
  const group = pages[index] ?? GROUPS[0];
  const list = wordsIn(group?.id ?? 'pets').filter(
    (w) => w.picture.kind !== 'photo' || photos[w.picture.slot].length > 0,
  );
  const book = layoutBook(layout.area, list.length);

  useEffect(() => {
    void loadClips(WORDS.filter((w) => isMet(words, w.id)).map((w) => lineId.calm(w.id)));
  }, [words]);

  const turn = (delta: number) => {
    sfx.play('flip');
    setPage(Math.min(pages.length - 1, Math.max(0, index + delta)));
  };

  return (
    <div className="ew-book-screen" data-testid="ew-book" data-page={group?.id}>
      <div className="ew-hero-spot" style={at(layout.hero)}>
        <Hero pose="stand" talking={voice.line !== null} />
      </div>
      <button
        type="button"
        className="ew-round-button"
        aria-label="Back"
        style={at(layout.ear)}
        onClick={() => {
          sfx.play('tap');
          onBack();
        }}
      >
        <span className="ew-round-button__face">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <BackIcon />
          </svg>
        </span>
      </button>
      <div className="ew-page" style={at(book.page)} />
      {list.map((w, i) => {
        const cell = book.cells[i];
        if (!cell) return null;
        const met = isMet(words, w.id);
        const known = isKnown(words, w.id);
        return (
          <div
            key={w.id}
            className="ew-space"
            data-word={w.id}
            data-met={met}
            data-known={known}
            style={at(cell)}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button > 0 || !met) return;
              voice.say([lineId.calm(w.id)]);
            }}
          >
            {met ? (
              <div className="ew-space__sticker">
                <Sticker face={{ kind: 'word', word: w.id, photo: 0 }} photos={photos} />
              </div>
            ) : (
              <div
                className={
                  w.picture.kind === 'photo'
                    ? 'ew-space__outline ew-space__outline--round'
                    : 'ew-space__outline'
                }
              />
            )}
            {known && (
              <svg className="ew-space__star" viewBox="0 0 100 100" aria-hidden="true">
                <GoldStar />
              </svg>
            )}
          </div>
        );
      })}
      {index > 0 && (
        <button
          type="button"
          className="ew-round-button"
          aria-label="Previous page"
          style={at(book.prev)}
          onClick={() => turn(-1)}
        >
          <span className="ew-round-button__face">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <ArrowIcon direction="left" />
            </svg>
          </span>
        </button>
      )}
      {index < pages.length - 1 && (
        <button
          type="button"
          className="ew-round-button"
          aria-label="Next page"
          style={at(book.next)}
          onClick={() => turn(1)}
        >
          <span className="ew-round-button__face">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <ArrowIcon direction="right" />
            </svg>
          </span>
        </button>
      )}
      <div
        className="ew-dots"
        style={{
          left: book.prev.x + book.prev.w,
          top: book.prev.y,
          width: book.next.x - book.prev.x - book.prev.w,
          height: book.prev.h,
        }}
      >
        {pages.map((p, i) => (
          <span key={p.id} className="ew-dot" data-current={i === index} />
        ))}
      </div>
    </div>
  );
}
