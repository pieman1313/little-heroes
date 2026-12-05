import { useState, type FormEvent } from 'react';
import { normalizeName } from '@kit/names';
import { updateProfile, useProfile, useStoredProfile } from '@kit/profile';
import { games } from '../games';
import { strings } from '../strings';

const t = strings.child;

/** The child's name, with an upper-case preview, and extra words such as MAMA and TATA. */
export function ChildPage() {
  const stored = useStoredProfile();
  const profile = useProfile();
  const [word, setWord] = useState('');

  const addWord = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeName(word);
    if (!normalized) return;
    void updateProfile((current) =>
      current.words.some((w) => normalizeName(w) === normalized)
        ? current
        : { ...current, words: [...current.words, normalized] },
    );
    setWord('');
  };

  const removeWord = (normalized: string) =>
    void updateProfile((current) => ({
      ...current,
      words: current.words.filter((w) => normalizeName(w) !== normalized),
    }));

  return (
    <>
      <section className="card">
        <h2>{t.title}</h2>
        <label className="field">
          <span className="field__label">{t.nameLabel}</span>
          <input
            className="input input--big"
            type="text"
            name="childName"
            value={stored.childName}
            placeholder={t.namePlaceholder}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => {
              const childName = event.target.value;
              void updateProfile((current) => ({ ...current, childName }));
            }}
          />
        </label>
        <p className="muted">{t.previewLabel}</p>
        <p className="name-preview" data-testid="name-preview" lang="ro">
          {profile.childName || <span className="name-preview__empty">{t.previewEmpty}</span>}
        </p>
        <p className="muted">{t.nameHelp}</p>
      </section>

      <section className="card">
        <h2>{t.wordsTitle}</h2>
        <p className="muted">{t.wordsHelp}</p>
        <form className="row" onSubmit={addWord}>
          <label className="field field--grow">
            <span className="visually-hidden">{t.wordLabel}</span>
            <input
              className="input"
              type="text"
              name="word"
              value={word}
              placeholder={t.wordPlaceholder}
              maxLength={30}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => setWord(event.target.value)}
            />
          </label>
          <button type="submit" className="button button--primary" disabled={!normalizeName(word)}>
            {t.add}
          </button>
        </form>
        {profile.words.length === 0 ? (
          <p className="muted">{t.noWords}</p>
        ) : (
          <ul className="chips" aria-label={t.wordsTitle} lang="ro">
            {profile.words.map((w) => (
              <li key={w} className="chip">
                <span>{w}</span>
                <button
                  type="button"
                  className="chip__remove"
                  aria-label={t.remove(w)}
                  onClick={() => removeWord(w)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>{t.usedByTitle}</h2>
        <UsedBy />
      </section>
    </>
  );
}

/** Each game that uses the name or the extra words, and how. */
function UsedBy() {
  const users = games.filter((game) => game.uses?.name || game.uses?.words);
  if (users.length === 0) return <p className="muted">{t.usedByNone}</p>;
  return (
    <ul className="used-by">
      {users.map((game) => (
        <li key={game.id}>
          <a href={`#/parent/games/${game.id}`}>{game.title}</a>:{' '}
          {[game.uses?.name, game.uses?.words].filter(Boolean).join(' ')}
        </li>
      ))}
    </ul>
  );
}
