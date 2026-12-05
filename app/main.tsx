import './fonts.css';
import './app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installAudioUnlock } from '@kit/audio';
import { loadStorage, readStored, storageKeys, writeStored } from '@kit/storage';
import { App } from './App';
import { registerServiceWorker } from './pwa';

/** What the app remembers about itself under the `app` key. */
interface AppState {
  /** The first-launch welcome has been shown. */
  welcomed?: boolean;
}

async function start(): Promise<void> {
  installAudioUnlock();
  registerServiceWorker();

  // Load everything stored before the first screen, so hooks read synchronously.
  await Promise.race([loadStorage(), new Promise((resolve) => setTimeout(resolve, 3000))]);

  const state = readStored<AppState>(storageKeys.app) ?? {};
  const firstLaunch = !state.welcomed;
  if (firstLaunch) {
    void writeStored(storageKeys.app, { ...state, welcomed: true });
    // Ask the browser to keep this tablet's data safe from storage clean-up.
    navigator.storage?.persist?.().catch(() => false);
    // Open the parent area at Child, once.
    history.replaceState(null, '', '#/parent/child');
  }

  const root = document.getElementById('root');
  if (!root) throw new Error('Missing #root');
  createRoot(root).render(
    <StrictMode>
      <App firstLaunch={firstLaunch} />
    </StrictMode>,
  );
}

void start();
