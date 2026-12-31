// Builds the game, serves it, and opens it in headless Chromium. Talks to the
// browser through the DevTools protocol, so no extra packages are needed.

import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';

const CHROMIUM = process.env.CHROMIUM ?? 'chromium';
const FLAGS = [
  '--headless',
  '--no-sandbox',
  '--disable-gpu-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--window-size=1280,720',
];
const PORT = 4173;
// Software rendering is slow, and a small picture helps.
const PICTURE = { width: 480, height: 270, deviceScaleFactor: 1, mobile: false };
const START_TIMEOUT_MS = 30_000;
const WAIT_TIMEOUT_MS = 60_000;
const POLL_MS = 100;

export const hasChromium = () => spawnSync(CHROMIUM, ['--version']).status === 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The address for the DevTools protocol, which Chromium prints when it starts. */
function getDebuggerAddress(chromium) {
  return new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(
      () => reject(new Error(`Chromium did not start:\n${output}`)),
      START_TIMEOUT_MS,
    );
    chromium.stderr.on('data', (data) => {
      output += data;
      const address = output.match(/DevTools listening on (ws:\S+)/)?.[1];
      if (!address) return;
      clearTimeout(timer);
      resolve(address);
    });
    chromium.once('error', reject);
    chromium.once('exit', () => reject(new Error(`Chromium stopped:\n${output}`)));
  });
}

/**
 * Open the built game as a first visit. `errors` collects everything that the
 * page reports as an error. Call close() at the end, whatever happens.
 */
export async function openGame(search = '') {
  const folder = mkdtempSync(join(tmpdir(), 'diamond-sneak-test-'));
  const cleanups = [() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 })];
  const close = async () => {
    while (cleanups.length > 0) await cleanups.pop()();
  };

  try {
    const shared = { root: fileURLToPath(new URL('../..', import.meta.url)), logLevel: 'error' };
    // Not in dist/, which may be waiting to be uploaded.
    const outDir = join(folder, 'dist');
    await build({ ...shared, build: { outDir } });
    // A strict port, so that this never tests some other server.
    const server = await preview({
      ...shared,
      build: { outDir },
      preview: { port: PORT, strictPort: true, host: 'localhost' },
    });
    cleanups.push(() => server.close());

    const chromium = spawn(
      CHROMIUM,
      [...FLAGS, '--remote-debugging-port=0', `--user-data-dir=${join(folder, 'profile')}`],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    const stopped = new Promise((resolve) => {
      chromium.once('exit', resolve);
      chromium.once('error', resolve);
    });
    cleanups.push(() => {
      chromium.kill();
      return stopped;
    });
    const socket = new WebSocket(await getDebuggerAddress(chromium));
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = () => reject(new Error('Could not connect to Chromium'));
    });
    cleanups.push(() => socket.close());

    const errors = [];
    const waiting = new Map();
    let lastId = 0;
    let sessionId;
    socket.onmessage = ({ data }) => {
      const { id, result, error, method, params } = JSON.parse(data);
      if (id !== undefined) {
        const { resolve, reject } = waiting.get(id);
        waiting.delete(id);
        if (error) reject(new Error(error.message));
        else resolve(result);
      } else if (method === 'Runtime.exceptionThrown') {
        const { exception, text } = params.exceptionDetails;
        errors.push(exception?.description ?? text);
      } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
        errors.push(params.args.map(({ value, description }) => value ?? description).join(' '));
      } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
        errors.push(`${params.entry.text} ${params.entry.url ?? ''}`);
      }
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        lastId += 1;
        waiting.set(lastId, { resolve, reject });
        socket.send(JSON.stringify({ id: lastId, sessionId, method, params }));
      });

    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.enable');
    /** Change the size of the page, or go back to the small one. */
    const resize = (size = {}) =>
      send('Emulation.setDeviceMetricsOverride', { ...PICTURE, ...size });
    await resize();

    /** Run code in the page and return its value. */
    async function evaluate(expression) {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
      });
      if (exceptionDetails) {
        throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      }
      return result.value;
    }

    /** Wait until an expression is true in the page. */
    async function waitFor(expression) {
      const deadline = Date.now() + WAIT_TIMEOUT_MS;
      while (!(await evaluate(expression))) {
        if (errors.length > 0) throw new Error(`The page has errors:\n${errors.join('\n')}`);
        if (Date.now() > deadline) throw new Error(`Waited too long for: ${expression}`);
        await sleep(POLL_MS);
      }
    }

    /** Load the page, also again. The menu has text when the game is ready. */
    async function load() {
      await send('Page.navigate', { url: `http://localhost:${PORT}/${search}` });
      await waitFor(`!!document.querySelector('#house-list button')`);
    }

    /** Press the mouse at the first [x, y], move through the others and let go. */
    async function drag(points) {
      const mouse = (type, [x, y], buttons) =>
        send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
      await mouse('mousePressed', points[0], 1);
      for (const point of points.slice(1)) await mouse('mouseMoved', point, 1);
      await mouse('mouseReleased', points.at(-1), 0);
    }

    await load();
    return { errors, evaluate, waitFor, drag, resize, load, send, close };
  } catch (error) {
    await close();
    throw error;
  }
}
