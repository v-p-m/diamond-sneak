import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// public/version.json is the single source of truth for the release version.
// It is baked into the bundle here, and also served as a plain file, so an old
// cached bundle can notice that the server has a different version.
const { version } = JSON.parse(
  readFileSync(new URL('./public/version.json', import.meta.url), 'utf8'),
);

/**
 * The built files keep their names, so an upload replaces the old ones. This adds
 * a hash of the contents to their addresses in index.html instead, so browsers
 * never run an old cached file with a new page.
 */
const addContentHashes = {
  name: 'add-content-hashes',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) =>
      html.replace(/(?<=(?:src|href)=")\.\/(assets\/[^"?]+)(?=")/g, (address, fileName) => {
        const file = bundle[fileName];
        if (!file) throw new Error(`${fileName} is not in the build`);
        const hash = createHash('sha256').update(file.code ?? file.source).digest('hex');
        return `${address}?v=${hash.slice(0, 8)}`;
      }),
  },
};

export default defineConfig({
  plugins: [addContentHashes],
  // Relative asset URLs let dist/ work from any subfolder on a web server.
  base: './',
  // Three.js alone is larger than the default limit.
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
});
