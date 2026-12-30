import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'vite';

const editableSystems = new Set([
  'bushes',
  'grass',
  'creatures',
  'player',
  'world',
  'sky',
  'environment',
  'rain',
]);
const savePath = '/__valoria/live-editor/save';

function sendJson(response, status, value) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(value));
}

async function saveSources(request, response, root, suppressHmr) {
  const origin = request.headers.origin;
  const host = request.headers.host;
  if (!origin || !host || new URL(origin).host !== host) {
    sendJson(response, 403, { error: 'Penyimpanan hanya menerima permintaan same-origin dari Vite lokal.' });
    return;
  }

  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 512 * 1024) {
      sendJson(response, 413, { error: 'Ukuran sumber melebihi batas 512 KiB.' });
      return;
    }
    chunks.push(chunk);
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    sendJson(response, 400, { error: 'Body permintaan harus berupa JSON yang valid.' });
    return;
  }

  const { systemId, configText, recipeCode } = payload;
  if (!editableSystems.has(systemId) || typeof configText !== 'string' || typeof recipeCode !== 'string') {
    sendJson(response, 400, { error: 'Sistem atau sumber yang dikirim tidak valid.' });
    return;
  }
  if (configText.length > 256 * 1024 || recipeCode.length > 256 * 1024) {
    sendJson(response, 413, { error: 'Config atau recipe melebihi batas 256 KiB.' });
    return;
  }
  try {
    JSON.parse(configText);
  } catch {
    sendJson(response, 400, { error: 'config.json tidak valid.' });
    return;
  }

  const folder = path.resolve(root, 'src', 'systems', systemId);
  const entries = [
    { name: 'config.json', content: configText },
    { name: 'recipe.js', content: recipeCode },
  ];
  const staged = [];
  const committed = [];

  try {
    for (const entry of entries) {
      const target = path.resolve(folder, entry.name);
      if (!target.startsWith(`${folder}${path.sep}`)) throw new Error('Path sumber keluar dari folder sistem.');
      let previous = null;
      try {
        previous = await readFile(target);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      const temporary = `${target}.${randomUUID()}.tmp`;
      await writeFile(temporary, entry.content, { encoding: 'utf8', flag: 'wx' });
      staged.push({ target, temporary, previous });
      suppressHmr(target);
    }

    for (const item of staged) {
      await rename(item.temporary, item.target);
      committed.push(item);
    }
  } catch (error) {
    for (const item of committed.reverse()) {
      if (item.previous) {
        const restorePath = `${item.target}.${randomUUID()}.restore`;
        await writeFile(restorePath, item.previous, { flag: 'wx' });
        await rename(restorePath, item.target);
      } else {
        await rm(item.target, { force: true });
      }
    }
    sendJson(response, 500, { error: `Gagal menyimpan sumber: ${error.message}` });
    return;
  } finally {
    await Promise.all(staged.map(({ temporary }) => rm(temporary, { force: true })));
  }

  sendJson(response, 200, { ok: true });
}

function localLiveEditorSave() {
  const suppressedFiles = new Set();
  const suppressHmr = (file) => {
    suppressedFiles.add(file);
    setTimeout(() => suppressedFiles.delete(file), 1200);
  };

  return {
    name: 'valoria-local-live-editor-save',
    handleHotUpdate({ file }) {
      if (suppressedFiles.has(file)) return [];
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== savePath) {
          next();
          return;
        }
        if (request.method !== 'POST') {
          sendJson(response, 405, { error: 'Gunakan metode POST.' });
          return;
        }
        const address = server.httpServer?.address();
        const bindAddress = typeof address === 'object' && address ? address.address : '';
        const isLoopback = bindAddress === '::1' || bindAddress.startsWith('127.') || bindAddress.startsWith('::ffff:127.');
        if (!isLoopback) {
          sendJson(response, 403, { error: 'Endpoint simpan hanya aktif saat Vite terikat ke loopback.' });
          return;
        }
        saveSources(request, response, server.config.root, suppressHmr).catch((error) => {
          if (!response.headersSent) sendJson(response, 500, { error: error.message });
          else response.destroy(error);
        });
      });
    },
  };
}

export default defineConfig({
  server: {
    host: '127.0.0.1',
  },
  plugins: [localLiveEditorSave()],
});
