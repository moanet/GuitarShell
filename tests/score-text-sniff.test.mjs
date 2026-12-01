import assert from 'node:assert/strict';
import { sniffScoreText, withScoreExtension } from '../js/services/score/score-text-sniff.js';

const file = (text, type = 'application/octet-stream') => new Blob([text], { type });
let passed = 0;

async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

await check('GTM syntax 命中六线谱', async () => {
  const result = await sniffScoreText(file('# syntax=tab\n# time=4/4\n\ne|0---|\nB|----|'));
  assert.equal(result.kind, 'gtm');
});

await check('两行以上 e| / B| 谱表命中六线谱', async () => {
  const result = await sniffScoreText(file('e|0---|\nB|----|\nG|----|'));
  assert.equal(result.kind, 'gtm');
});

await check('单行谱表不误判', async () => {
  const result = await sniffScoreText(file('e|0---|'));
  assert.equal(result.kind, '');
});

await check('ChordPro 指令命中弹唱谱', async () => {
  const result = await sniffScoreText(file('{title: 小星星}\n{start_of_chorus}\n[C]一闪一闪'));
  assert.equal(result.kind, 'cho');
});

await check('两个行内和弦命中弹唱谱', async () => {
  const result = await sniffScoreText(file('[C]一闪一闪 [Am]亮晶晶\n[F]挂在 [G]天上'));
  assert.equal(result.kind, 'cho');
});

await check('普通文本不误判', async () => {
  const result = await sniffScoreText(file('这是一段普通歌词，没有和弦标记。'));
  assert.equal(result.kind, '');
});

await check('含 NUL 的二进制不误判', async () => {
  const result = await sniffScoreText(file('abc\u0000def'));
  assert.equal(result.kind, '');
});

await check('无扩展名补 .gtm / .cho', () => {
  assert.equal(withScoreExtension('无后缀六线谱', 'gtm'), '无后缀六线谱.gtm');
  assert.equal(withScoreExtension('无后缀弹唱', 'cho'), '无后缀弹唱.cho');
});

await check('已有扩展名不改名', () => {
  assert.equal(withScoreExtension('已有.gtm', 'gtm'), '已有.gtm');
  assert.equal(withScoreExtension('已有.bin', 'gtm'), '已有.bin');
});

await check('空名称与未知类型保持原样', () => {
  assert.equal(withScoreExtension('', 'gtm'), '未命名乐谱.gtm');
  assert.equal(withScoreExtension('普通文本', ''), '普通文本');
});

console.log(`\nscore-text-sniff 通过：${passed} 项`);
