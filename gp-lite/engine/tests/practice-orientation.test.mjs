// 0.2.x E：GP-lite 横屏方向会话，只验证请求语义与降级，不依赖真实 WebView。
import assert from 'node:assert/strict';
import {
  PRACTICE_ORIENTATION,
  getOrientationPlugin,
  setPracticeOrientation
} from '../proto/practice-orientation.js';

let pass = 0;
const fail = [];
const pending = [];
function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      pending.push(result.then(() => {
        pass += 1;
        console.log(`  ok   ${name}`);
      }).catch((err) => {
        fail.push(name);
        console.log(`  FAIL ${name}\n       ${err.message}`);
      }));
      return;
    }
    pass += 1;
    console.log(`  ok   ${name}`);
  } catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

console.log('0.2.x · practice orientation');

test('原生插件存在时按 user / portrait 请求', async () => {
  const calls = [];
  const plugin = { set: async ({ mode }) => { calls.push(mode); return { mode }; } };
  const user = await setPracticeOrientation(PRACTICE_ORIENTATION.USER, { plugin });
  const portrait = await setPracticeOrientation(PRACTICE_ORIENTATION.PORTRAIT, { plugin });
  assert.equal(user.ok, true);
  assert.equal(user.native, true);
  assert.equal(portrait.ok, true);
  assert.deepEqual(calls, ['user', 'portrait']);
});

test('非 App 模式不触碰原生插件', async () => {
  let calls = 0;
  const plugin = { set: async () => { calls += 1; } };
  const result = await setPracticeOrientation(PRACTICE_ORIENTATION.USER, { plugin, appMode: false });
  assert.equal(result.skipped, true);
  assert.equal(calls, 0);
});

test('没有插件时安静降级，不抛错', async () => {
  const result = await setPracticeOrientation(PRACTICE_ORIENTATION.USER, { win: {} });
  assert.equal(result.ok, true);
  assert.equal(result.native, false);
  assert.equal(result.skipped, true);
});

test('插件失败返回 ok=false 且保留 mode', async () => {
  const plugin = { set: async () => { throw new Error('no activity'); } };
  const result = await setPracticeOrientation(PRACTICE_ORIENTATION.PORTRAIT, { plugin });
  assert.equal(result.ok, false);
  assert.equal(result.mode, 'portrait');
  assert.equal(result.reason, 'no activity');
});

test('识别 Capacitor 插件代理，不接受没有 set 的对象', () => {
  const plugin = { set: async () => ({ mode: 'user' }) };
  assert.equal(getOrientationPlugin({ Capacitor: { Plugins: { Orientation: plugin } } }), plugin);
  assert.equal(getOrientationPlugin({ Capacitor: { Plugins: { Orientation: {} } } }), null);
});

await Promise.all(pending);
console.log(`\n0.2.x practice orientation: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
