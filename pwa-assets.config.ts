import { defineConfig, type Preset } from '@vite-pwa/assets-generator/config';
import { theme } from './kit/theme.ts';

// `npm run icons` turns public/icon.svg into the PNG icons the manifest and index.html use.
// The PNGs are committed, so a normal build doesn't need to run this.
const background = theme.app.backgroundColor;

const preset: Preset = {
  transparent: { sizes: [192, 512], favicons: [[48, 'favicon.ico']] },
  maskable: { sizes: [512], padding: 0.3, resizeOptions: { background } },
  apple: { sizes: [180], padding: 0.25, resizeOptions: { background } },
};

export default defineConfig({
  preset,
  images: ['public/icon.svg'],
});
