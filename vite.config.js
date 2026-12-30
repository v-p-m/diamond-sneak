import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// public/version.json is the single source of truth for the release version.
// It is baked into the bundle here, and also served as a plain file, so an old
// cached bundle can notice that the server has a different version.
const { version } = JSON.parse(
  readFileSync(new URL('./public/version.json', import.meta.url), 'utf8'),
);

export default defineConfig({
  // Relative asset URLs let dist/ work from any subfolder on a web server.
  base: './',
  // Three.js alone is larger than the default limit.
  build: { chunkSizeWarningLimit: 800 },
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
});
