import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SCORE_FORMAT,
  detectScoreFormat,
  isGpScore,
  isGpLiteScore
} from '../../../js/services/score/score-format.js';

test('旧版 GP3–GP5 扩展名进入 GP 解析分支，而不是未知格式', () => {
  for (const ext of ['gp3', 'gp4', 'gp5']) {
    const name = `legacy.${ext}`;
    assert.equal(detectScoreFormat(name, 'application/octet-stream'), SCORE_FORMAT.GP, name);
    assert.equal(isGpScore(name), true, name);
  }
});

test('GP3–GP5 不进入 GP-lite 可播放列表', () => {
  assert.equal(isGpLiteScore('legacy.gp5'), false);
  assert.equal(isGpLiteScore('score.gp'), true);
  assert.equal(isGpLiteScore('score.gpx'), true);
});
