import test from 'node:test';
import assert from 'node:assert/strict';

// 临时：CI 门禁红绿验证专用（2026-12-16）。
// 目的：确认 npm test 失败时 GitHub Actions 的 Node unit tests 步骤会变红。
// 验证完成后立即删除本文件并推送还原，不作为长期测试保留。
test('CI red-check 临时用例（预期失败，验证后删除）', () => {
  assert.equal(1, 2);
});
