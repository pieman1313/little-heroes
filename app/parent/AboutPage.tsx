import { useEffect, useState } from 'react';
import { usePictureLibrary } from '@kit/pictures';
import { strings } from '../strings';

const t = strings.about;

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

interface StorageInfo {
  usage?: number;
  quota?: number;
  persisted?: boolean;
}

/** The app version, storage used, and install instructions as plain text. */
export function AboutPage() {
  const pictures = usePictureLibrary();
  const [info, setInfo] = useState<StorageInfo>({});

  useEffect(() => {
    let cancelled = false;
    const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
    void Promise.all([
      storage?.estimate?.().catch(() => undefined),
      storage?.persisted?.().catch(() => undefined),
    ]).then(([estimate, persisted]) => {
      if (!cancelled) setInfo({ usage: estimate?.usage, quota: estimate?.quota, persisted });
    });
    return () => {
      cancelled = true;
    };
  }, [pictures.length]);

  return (
    <>
      <section className="card">
        <h2>{t.title}</h2>
        <dl className="facts">
          <dt>{t.version}</dt>
          <dd data-testid="app-version">{__APP_VERSION__}</dd>
          <dt>{t.built}</dt>
          <dd>{__BUILD_DATE__}</dd>
          <dt>{t.storage}</dt>
          <dd>
            {info.usage !== undefined && info.quota !== undefined
              ? t.storageValue(formatBytes(info.usage), formatBytes(info.quota))
              : t.storageUnknown}
          </dd>
          <dt>{t.persistent}</dt>
          <dd>{info.persisted === undefined ? t.storageUnknown : info.persisted ? t.yes : t.no}</dd>
          <dt>{t.pictures}</dt>
          <dd>{pictures.length}</dd>
        </dl>
        <p className="muted">{t.privacy}</p>
      </section>
      <section className="card">
        <h2>{t.installTitle}</h2>
        {t.install.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>
    </>
  );
}
