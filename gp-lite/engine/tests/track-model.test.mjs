import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TRACK_VOLUME,
  clampTrackVolume,
  trackGainForVolume,
  normalizeVisibleTracks,
  visibleTracksFromLegacy,
  isTrackAudible
} from '../proto/track-model.js';

test('clampTrackVolume：非有限回退默认、越界钳制、四舍五入', () => {
  assert.equal(clampTrackVolume(undefined), DEFAULT_TRACK_VOLUME);
  assert.equal(clampTrackVolume(NaN), DEFAULT_TRACK_VOLUME);
  assert.equal(clampTrackVolume(-12), 0);
  assert.equal(clampTrackVolume(140), 100);
  assert.equal(clampTrackVolume(75.4), 75);
  assert.equal(clampTrackVolume(75.5), 76);
  assert.equal(clampTrackVolume('60'), 60);
});

test('trackGainForVolume：0 静音、50→1、75→2.25、100→4，曲线无状态', () => {
  assert.equal(trackGainForVolume(0), 0);
  assert.equal(trackGainForVolume(50), 1);
  assert.equal(trackGainForVolume(75), 2.25);
  assert.equal(trackGainForVolume(100), 4);
  // 单轨 / 双轨走同一曲线，同一音量增益一致
  assert.equal(trackGainForVolume(75), trackGainForVolume(75));
});

test('normalizeVisibleTracks：长度=轨数、逐项转布尔、非法兜底全 false', () => {
  assert.deepEqual(normalizeVisibleTracks([1, 0], 2), [true, false]);
  assert.deepEqual(normalizeVisibleTracks([0, 'x', false], 3), [false, true, false]);
  assert.deepEqual(normalizeVisibleTracks(null, 2), [false, false]);
  assert.deepEqual(normalizeVisibleTracks([true, true]), []);
  assert.deepEqual(normalizeVisibleTracks([true], 0), []);
});

test('visibleTracksFromLegacy：pair→全可见；single+0→[T,F]；single+1→[F,T]；非法索引回退 0', () => {
  assert.deepEqual(visibleTracksFromLegacy({ viewMode: 'pair', trackIndex: 0 }, 2), [true, true]);
  assert.deepEqual(visibleTracksFromLegacy({ viewMode: 'single', trackIndex: 0 }, 2), [true, false]);
  assert.deepEqual(visibleTracksFromLegacy({ viewMode: 'single', trackIndex: 1 }, 2), [false, true]);
  assert.deepEqual(visibleTracksFromLegacy({ viewMode: 'single', trackIndex: 9 }, 2), [true, false]);
  assert.deepEqual(visibleTracksFromLegacy({ viewMode: 'pair' }, 3), [true, true, true]);
  assert.deepEqual(visibleTracksFromLegacy({}, 0), []);
});

test('isTrackAudible：无 solo 未 mute 发声、mute 静音；任一 solo 只发 solo；两 solo 同播；S 优先 M', () => {
  // 无 solo：未 mute 发声
  assert.equal(isTrackAudible(0, { mute: [false, false], solo: [false, false] }), true);
  // mute 静音
  assert.equal(isTrackAudible(0, { mute: [true, false], solo: [false, false] }), false);
  assert.equal(isTrackAudible(1, { mute: [true, false], solo: [false, false] }), true);
  // 任一 solo：非 solo 轨静音
  assert.equal(isTrackAudible(0, { mute: [false, false], solo: [false, true] }), false);
  assert.equal(isTrackAudible(1, { mute: [false, false], solo: [false, true] }), true);
  // 两 solo 同播
  assert.equal(isTrackAudible(0, { mute: [false, false], solo: [true, true] }), true);
  assert.equal(isTrackAudible(1, { mute: [false, false], solo: [true, true] }), true);
  // S 优先 M：同轨既 mute 又 solo 仍发声
  assert.equal(isTrackAudible(0, { mute: [true, false], solo: [true, false] }), true);
  // 缺省 flags 按空处理
  assert.equal(isTrackAudible(0, {}), true);
});
