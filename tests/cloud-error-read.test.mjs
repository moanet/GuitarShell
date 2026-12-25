import test from 'node:test';
import assert from 'node:assert/strict';
import { cloudError, describeCloudError, recordCloudFailure, readCloudFailure } from '../js/services/storage/cloud-error.js';

test('401 归到凭据错误，提示指向应用密码', () => {
  const info = describeCloudError(cloudError('账号或应用密码错误', { status: 401 }));
  assert.equal(info.kind, 'auth');
  assert.match(info.reason, /账号或应用密码错误/);
  assert.match(info.hint, /应用密码/);
  assert.equal(info.status, 401);
});

test('没有 status 的老错误也能靠文案识别凭据问题', () => {
  const info = describeCloudError(new Error('账号或应用密码错误'));
  assert.equal(info.kind, 'auth');
});

test('403 归到目录不可写', () => {
  const info = describeCloudError(cloudError('云端目录不可写', { status: 403 }));
  assert.equal(info.kind, 'forbidden');
  assert.match(info.hint, /权限/);
});

test('404 归到云端路径不存在', () => {
  const info = describeCloudError(cloudError('云端没有找到备份文件', { status: 404 }));
  assert.equal(info.kind, 'missing');
  assert.match(info.hint, /路径/);
});

test('5xx 归到服务端异常并带状态码', () => {
  const info = describeCloudError(cloudError('自建域名 服务异常（HTTP 502）', { status: 502 }));
  assert.equal(info.kind, 'server');
  assert.equal(info.status, 502);
  assert.match(info.reason, /502/);
});

test('超时单独成一档，去掉「已尝试」尾巴', () => {
  const err = cloudError('自建域名 响应超时（12 秒）（已尝试：自建域名 / Cloudflare Worker）', { code: 'TIMEOUT' });
  const info = describeCloudError(err);
  assert.equal(info.kind, 'timeout');
  assert.equal(info.reason, '自建域名 响应超时（12 秒）');
  assert.match(info.hint, /自建域名/);
});

test('网络不可达单独成一档，提示里带上试过的通道', () => {
  const err = cloudError('本地代理 网络不可达（已尝试：自建域名 / Cloudflare Worker）', { code: 'NETWORK' });
  const info = describeCloudError(err);
  assert.equal(info.kind, 'network');
  assert.equal(info.reason, '本地代理 网络不可达');
  assert.match(info.hint, /自建域名、Cloudflare Worker/);
});

test('取消不算失败原因，给空提示', () => {
  const info = describeCloudError(cloudError('已取消云同步任务', { code: 'CLOUD_CANCELLED' }));
  assert.equal(info.kind, 'cancel');
  assert.equal(info.hint, '');
});

test('未知错误保留原句，不吞成「连接失败」', () => {
  const info = describeCloudError(new Error('本机没有可打包的数据'));
  assert.equal(info.kind, 'unknown');
  assert.equal(info.reason, '本机没有可打包的数据');
  assert.match(info.hint, /重试/);
});

test('最近一次失败能写入再读回，坏数据不崩', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  try {
    recordCloudFailure('auth', describeCloudError(cloudError('账号或应用密码错误', { status: 401 })), '自建域名');
    const last = readCloudFailure();
    assert.equal(last.kind, 'auth');
    assert.equal(last.reason, '账号或应用密码错误');
    assert.equal(last.status, 401);
    assert.equal(last.endpoint, '自建域名');

    store.set('gs_cloud_last_error', 'not json');
    assert.equal(readCloudFailure(), null);

    store.set('gs_cloud_last_error', JSON.stringify({ at: 1 }));
    assert.equal(readCloudFailure(), null);
  } finally {
    delete globalThis.localStorage;
  }
});
