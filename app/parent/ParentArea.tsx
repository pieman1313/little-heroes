import './parent.css';
import { PARENT_PAGES, type ParentPage } from '../router';
import { strings } from '../strings';
import { AboutPage } from './AboutPage';
import { ChildPage } from './ChildPage';
import { GamesPage } from './GamesPage';
import { PicturesPage } from './PicturesPage';
import { PlayTimePage } from './PlayTimePage';
import { SoundPage } from './SoundPage';

interface ParentAreaProps {
  page: ParentPage;
  gameId?: string;
  /** First launch: show the welcome note with a skip button on the Child page. */
  welcome: boolean;
  onClose: () => void;
}

/** The grown-ups' screens: the only screens with text, sized for adults. */
export function ParentArea({ page, gameId, welcome, onClose }: ParentAreaProps) {
  return (
    <div className="parent">
      <header className="parent__header">
        <h1 className="parent__title">{strings.parent.title}</h1>
        <button type="button" className="button button--primary" onClick={onClose}>
          {strings.parent.backToGames}
        </button>
      </header>
      <nav className="parent__nav" aria-label={strings.parent.title}>
        {PARENT_PAGES.map((item) => (
          <a
            key={item}
            className="parent__nav-link"
            href={`#/parent/${item}`}
            aria-current={item === page ? 'page' : undefined}
          >
            {strings.parent.nav[item]}
          </a>
        ))}
      </nav>
      <main className="parent__main">
        {welcome && page === 'child' && (
          <section className="card card--welcome" aria-labelledby="welcome-title">
            <h2 id="welcome-title">{strings.welcome.title}</h2>
            <p>{strings.welcome.body}</p>
            <div className="row">
              <button type="button" className="button" onClick={onClose}>
                {strings.welcome.skip}
              </button>
              <button type="button" className="button button--primary" onClick={onClose}>
                {strings.welcome.done}
              </button>
            </div>
          </section>
        )}
        {page === 'child' && <ChildPage />}
        {page === 'pictures' && <PicturesPage />}
        {page === 'games' && <GamesPage gameId={gameId} />}
        {page === 'sound' && <SoundPage />}
        {page === 'playtime' && <PlayTimePage />}
        {page === 'about' && <AboutPage />}
      </main>
    </div>
  );
}
