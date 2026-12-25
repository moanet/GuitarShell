import { test } from 'node:test';
import assert from 'node:assert/strict';

// webdav.js 在模块内读 globalThis.location / localStorage 决定候选端点，Node 里得先补上
// （https 协议 → 只走 domain / worker 两条，不掺入本地代理）
globalThis.location = { protocol: 'https:' };
globalThis.localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {}
};

const { webdavService } = await import('../js/services/storage/webdav.js');

const PATH = 'GuitarShell/backup.json';
const PAYLOAD = JSON.stringify({ schema: 4, scores: [] });

function makeRes(status, body = '') {
  return { status, ok: status >= 200 && status < 300, text: async () => body };
}

function propfindBody(size) {
  return `<?xml version="1.0" encoding="utf-8"?><d:multistatus><d:response><d:propstat><d:prop>`
    + `<d:getcontentlength>${size}</d:getcontentlength>`
    + '</d:prop></d:propstat></d:response></d:multistatus>';
}

async function withFetch(handler, run) {
  const saved = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => handler(String(url), init);
  try {
    return await run();
  } finally {
    globalThis.fetch = saved;
  }
}

test('首次上传成功：PUT 临时 → 校验大小 → 删正式(404 放过) → MOVE', async () => {
  const size = new Blob([PAYLOAD]).size;
  const seen = [];
  const handler = (url, init) => {
    const method = String(init.method || 'GET').toUpperCase();
    seen.push({ method, url });
    if (method === 'PUT') return makeRes(201);
    if (method === 'PROPFIND') return makeRes(207, propfindBody(size));
    if (method === 'DELETE') return makeRes(404); // 首次上传没有正式文件
    if (method === 'MOVE') return makeRes(201);
    return makeRes(405);
  };

  const label = await withFetch(handler, () => webdavService.upload('u', 'p', PATH, PAYLOAD));

  assert.ok(label, '返回走的通道标签');
  assert.deepEqual(seen.map((r) => r.method), ['PUT', 'PROPFIND', 'DELETE', 'MOVE']);
  assert.ok(seen[0].url.endsWith(`/${PATH}.uploading`), '先写临时文件');
  assert.ok(seen[2].url.endsWith(`/${PATH}`), '再删正式文件');
  assert.ok(seen[3].url.endsWith(`/${PATH}.uploading`), 'MOVE 源是临时文件');
});

test('MOVE 被代理挡住（fetch 抛 TypeError）时回退正式文件 PUT 并清掉临时文件', async () => {
  const size = new Blob([PAYLOAD]).size;
  const seen = [];
  const handler = (url, init) => {
    const method = String(init.method || 'GET').toUpperCase();
    seen.push({ method, url });
    if (method === 'MOVE') throw new TypeError('Failed to fetch');
    if (method === 'PUT') return makeRes(201);
    if (method === 'PROPFIND') return makeRes(207, propfindBody(size));
    if (method === 'DELETE') return makeRes(204);
    return makeRes(405);
  };

  const label = await withFetch(handler, () => webdavService.upload('u', 'p', PATH, PAYLOAD));

  assert.ok(label);
  assert.deepEqual(
    seen.map((r) => r.method),
    ['PUT', 'PROPFIND', 'DELETE', 'MOVE', 'PUT', 'PROPFIND', 'DELETE'],
    'MOVE 失败后 PUT 正式文件、再校验、最后删临时文件'
  );
  assert.ok(seen[4].url.endsWith(`/${PATH}`), '回退写正式文件');
  assert.ok(seen[6].url.endsWith(`/${PATH}.uploading`), '回退成功后清临时文件');
});

test('401 立即中止，不带临时文件、不换端点', async () => {
  const seen = [];
  const handler = (url, init) => {
    seen.push(String(init.method || 'GET').toUpperCase());
    return makeRes(401);
  };

  await assert.rejects(
    withFetch(handler, () => webdavService.upload('u', 'p', PATH, PAYLOAD)),
    (err) => err.status === 401 && /账号或应用密码错误/.test(err.message)
  );
  assert.deepEqual(seen, ['PUT'], '401 不重试、不换线');
});

test('临时文件大小不符：删临时文件并报「上传校验失败」', async () => {
  const size = new Blob([PAYLOAD]).size + 1;
  const seen = [];
  const handler = (url, init) => {
    const method = String(init.method || 'GET').toUpperCase();
    seen.push({ method, url });
    if (method === 'PUT') return makeRes(201);
    if (method === 'PROPFIND') return makeRes(207, propfindBody(size));
    if (method === 'DELETE') return makeRes(204);
    return makeRes(405);
  };

  await assert.rejects(
    withFetch(handler, () => webdavService.upload('u', 'p', PATH, PAYLOAD)),
    (err) => /上传校验失败：临时文件大小/.test(err.message)
  );
  assert.deepEqual(seen.map((r) => r.method), ['PUT', 'PROPFIND', 'DELETE']);
  assert.ok(seen[2].url.endsWith(`/${PATH}.uploading`), '坏临时文件要删掉，不留在云端');
});

test('删旧备份失败（403）：报「替换失败」且保留临时文件', async () => {
  const size = new Blob([PAYLOAD]).size;
  const seen = [];
  const handler = (url, init) => {
    const method = String(init.method || 'GET').toUpperCase();
    seen.push({ method, url });
    if (method === 'PUT') return makeRes(201);
    if (method === 'PROPFIND') return makeRes(207, propfindBody(size));
    if (method === 'DELETE') return makeRes(403);
    return makeRes(405);
  };

  await assert.rejects(
    withFetch(handler, () => webdavService.upload('u', 'p', PATH, PAYLOAD)),
    (err) => err.status === 403 && /替换失败：无法删除旧备份/.test(err.message)
  );
  assert.deepEqual(seen.map((r) => r.method), ['PUT', 'PROPFIND', 'DELETE']);
  assert.ok(seen[2].url.endsWith(`/${PATH}`), '唯一一条 DELETE 打在正式文件上');
});
