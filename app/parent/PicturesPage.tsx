import { useEffect, useState, type ChangeEvent } from 'react';
import { deletePicture, pictureUrl, usePictureLibrary } from '@kit/pictures';
import { games } from '../games';
import { strings } from '../strings';
import { CropDialog } from './CropDialog';

const t = strings.pictures;

interface Queued {
  key: number;
  file: File;
}

let nextKey = 1;

/** My Pictures: add photos from the camera or gallery, crop them square, delete them. */
export function PicturesPage() {
  const pictures = usePictureLibrary();
  const [queue, setQueue] = useState<Queued[]>([]);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(null), 3000);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  const onFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setFailed(false);
    setQueue((current) => [...current, ...files.map((file) => ({ key: nextKey++, file }))]);
  };

  const next = () => setQueue((current) => current.slice(1));
  const current = queue[0];

  return (
    <section className="card">
      <h2>{t.title}</h2>
      <p className="muted">{t.help}</p>
      <label className="button button--primary file-button">
        <input
          className="file-button__input"
          type="file"
          accept="image/*"
          multiple
          onChange={onFiles}
          data-testid="picture-input"
        />
        {t.add}
      </label>
      {failed && (
        <p className="notice" role="status">
          {t.failed}
        </p>
      )}
      {pictures.length === 0 ? (
        <p className="muted">{t.empty}</p>
      ) : (
        <ul className="picture-grid" aria-label={t.title}>
          {pictures.map((picture, index) => (
            <li key={picture.id} className="picture-grid__item">
              <img src={pictureUrl(picture)} alt={t.picture(index + 1)} draggable={false} />
              <button
                type="button"
                className={
                  confirming === picture.id ? 'button button--danger' : 'button button--small'
                }
                aria-label={confirming === picture.id ? t.confirmDelete : t.deleteLabel(index + 1)}
                onClick={() => {
                  if (confirming === picture.id) {
                    setConfirming(null);
                    void deletePicture(picture.id);
                  } else {
                    setConfirming(picture.id);
                  }
                }}
              >
                {confirming === picture.id ? t.confirmDelete : t.delete}
              </button>
            </li>
          ))}
        </ul>
      )}
      {current && (
        <CropDialog
          key={current.key}
          file={current.file}
          remaining={queue.length - 1}
          onDone={next}
          onFailed={() => {
            setFailed(true);
            next();
          }}
        />
      )}
      <h3>{t.slotsTitle}</h3>
      <p className="muted">{t.slotsHelp}</p>
      <ul className="used-by">
        {games
          .filter((game) => game.pictureSlots?.length)
          .map((game) => (
            <li key={game.id}>
              <a href={`#/parent/games/${game.id}`}>{game.title}</a>:{' '}
              {game.pictureSlots?.map((slot) => t.slotLine(slot.label, slot.max)).join(', ')}
            </li>
          ))}
      </ul>
    </section>
  );
}
