// U6 · 第一批（自绘 checkbox / range / 文本数字输入）
// 约束：勾选框与滑杆不再交给系统绘制；数字输入去掉原生 spinner 与系统校验气泡，
// 越界只在页内描边 + 行内提示；数据读写仍走原生 input 的 value / checked。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const template = readFileSync(`${HERE}../pages/player.template.html`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

test('6 个勾选框都有自绘块，且原生 input 仍保留语义', () => {
  const boxes = template.match(/<input id="(follow|metronome|countin-on|sound|loop|accel)" type="checkbox"[^>]*>/g) || [];
  assert.equal(boxes.length, 6, `应有 6 个 checkbox，实际 ${boxes.length}`);
  const visuals = template.match(/<span class="check-visual" aria-hidden="true"><\/span>/g) || [];
  assert.equal(visuals.length, 6, `自绘块应 6 个，实际 ${visuals.length}`);
  for (const box of boxes) {
    assert.ok(box.includes('type="checkbox"'), '原生 checkbox 类型未保留');
  }
});

test('勾选框视觉 20×20，命中盒 44 高且透明覆盖', () => {
  assert.match(template, /\.check-visual \{[\s\S]*?width: 20px;[\s\S]*?height: 20px;/);
  assert.match(template, /\.check input \{[\s\S]*?height: 44px;[\s\S]*?opacity: 0;/);
  assert.match(template, /\.check input:checked \+ \.check-visual \{[\s\S]*?background: var\(--accent\)/);
  assert.match(template, /\.check-visual::after \{[\s\S]*?border-left: 2px solid var\(--on-primary\)/);
  assert.match(template, /\.check:has\(input:focus-visible\) \.check-visual \{[\s\S]*?outline: 2px solid var\(--accent\)/);
});

test('滑杆 appearance:none，轨道 4 高、拇指 18 圆，Webkit 与 Firefox 都有', () => {
  assert.match(template, /input\[type="range"\] \{[\s\S]*?-webkit-appearance: none;[\s\S]*?appearance: none;/);
  assert.match(template, /input\[type="range"\]::-webkit-slider-runnable-track \{[\s\S]*?height: 4px;[\s\S]*?var\(--range-fill/);
  assert.match(template, /input\[type="range"\]::-webkit-slider-thumb \{[\s\S]*?width: 18px;[\s\S]*?height: 18px;/);
  assert.match(template, /input\[type="range"\]::-moz-range-thumb \{[\s\S]*?width: 18px;/);
  assert.match(template, /function paintRange\(el\)[\s\S]*?--range-fill/);
  assert.match(template, /paintAllRanges\(\);/);
});

test('数字输入全部改 text + inputmode，type=number 清零', () => {
  assert.equal((template.match(/type="number"/g) || []).length, 0, '仍有 type="number"');
  for (const id of ['bpm', 'accel-target', 'accel-every', 'accel-step']) {
    const line = template.match(new RegExp(`id="${id}"[^>]*`))[0];
    assert.ok(line.includes('type="text"'), `${id} 未改 type=text`);
    assert.ok(line.includes('inputmode="numeric"'), `${id} 缺 inputmode`);
    assert.ok(line.includes('data-min=') && line.includes('data-max='), `${id} 缺值域声明`);
  }
});

test('越界只做行内提示，不依赖系统 :invalid 气泡', () => {
  assert.match(template, /function attachNumericField\(input\)[\s\S]*?is-invalid/);
  assert.match(template, /\.field-hint \{[\s\S]*?color: var\(--danger-text\)/);
  assert.match(template, /\.bpm-input\.is-invalid,[\s\S]*?\.mini-input\.is-invalid \{[\s\S]*?outline: 1px solid var\(--danger-text\)/);
  assert.equal(/input:invalid|:invalid \{/.test(template), false, '仍引用系统 :invalid');
  const vars = { bpm: 'bpmInput', 'accel-target': 'accelTargetInput', 'accel-every': 'accelEveryInput', 'accel-step': 'accelStepInput' };
  for (const [id, varName] of Object.entries(vars)) {
    assert.match(template, new RegExp(`attachNumericField\\(${varName}\\)`), `${id} 未接入校验`);
  }
});

test('1b：预备拍固定 1 小节且默认不勾，节拍器 / 预备拍勾选记忆', () => {
  const countinInput = template.match(/<input id="countin-on" type="checkbox"[^>]*>/)[0];
  assert.ok(!/checked/.test(countinInput), '预备拍默认应不勾选（HTML 无 checked）');
  assert.ok(!/id="countin-choice"/.test(template), '不应再有预备拍长度选择器宿主');
  assert.ok(!/countInSelect/.test(template), '不应再引用 countInSelect');
  assert.match(template, /function currentCountInBars\(\) \{[\s\S]*?return countInOn\.checked \? 1 : 0;/);
  assert.match(template, /const METRONOME_PREF_KEY = 'gs-player-metronome'/);
  assert.match(template, /function saveMetronomePref\(\)/);
  assert.match(template, /function loadMetronomePref\(\)/);
  assert.match(template, /metronomeBox\.addEventListener\('change', \(\) => \{\s*saveMetronomePref\(\)/);
  assert.match(template, /loadCountInPref\(\);\s*loadMetronomePref\(\);/);
  assert.match(template, /countInOn\.checked = Boolean\(pref && pref\.on === true\)/);
});

test('1d-a：倍速 7 档预设、BPM 变色提醒与宽范围通道', () => {
  // 7 档按钮齐全，复用 .seg-btn 分段视觉
  assert.match(template, /<div class="seg speed-presets" id="speed-presets" role="group" aria-label="倍速快捷预设">/);
  for (const f of ['0.25', '0.5', '0.75', '1', '1.25', '1.5', '2']) {
    assert.ok(new RegExp(`data-factor="${f}"`).test(template), `缺少档位 ${f}x`);
  }
  assert.equal((template.match(/class="seg-btn" data-factor=/g) || []).length, 7, '应有 7 个档位按钮');
  // 档位常量 + 宽范围（手动 30–240 之外的倍速值）
  assert.match(template, /const SPEED_FACTORS = \[0\.25, 0\.5, 0\.75, 1, 1\.25, 1\.5, 2\];/);
  assert.match(template, /const SPEED_BPM_MIN = 10;/);
  assert.match(template, /const SPEED_BPM_MAX = 480;/);
  assert.match(template, /function clampSpeedBpm\(value\) \{[\s\S]*?Math\.min\(SPEED_BPM_MAX, Math\.max\(SPEED_BPM_MIN, bpm\)\)/);
  // setBpm 宽通道：options.wide 走 clampSpeedBpm，默认仍 clampBpm（手动输入约束不变）
  assert.match(template, /function setBpm\(value, options = \{\}\) \{[\s\S]*?options\.wide \? clampSpeedBpm\(value\) : clampBpm\(value\)/);
  // 应用档位 = 基准 BPM × 倍率，走 wide
  assert.match(template, /function applySpeedFactor\(factor\) \{[\s\S]*?setBpm\(baseTempo\(\) \* f, \{ wide: true \}\)/);
  // 高亮按倍率反查，命中才 is-on + aria-pressed
  assert.match(template, /function syncSpeedPresets\(\) \{[\s\S]*?querySelectorAll\('\[data-factor\]'\)[\s\S]*?Math\.abs\(current - base \* f\) < 0\.5[\s\S]*?classList\.toggle\('is-on', active\)[\s\S]*?setAttribute\('aria-pressed', active \? 'true' : 'false'\)/);
  // syncBpmControl 联动：偏离原速给 meta 文本与输入框加 is-adjusted，并刷新档位高亮
  assert.match(template, /metaBpmTextEl\) metaBpmTextEl\.classList\.toggle\('is-adjusted', adjusted\)/);
  assert.match(template, /if \(bpmInput\) bpmInput\.classList\.toggle\('is-adjusted', adjusted\)/);
  assert.match(template, /syncSpeedPresets\(\);/);
  // 变色样式
  assert.match(template, /#meta-bpm-text\.is-adjusted,[\s\S]*?\.bpm-input\.is-adjusted \{ color: var\(--accent\); \}/);
  // 容器事件委托
  assert.match(template, /speedPresets\?\.addEventListener\('click', \(event\) => \{[\s\S]*?closest\?\.\('\[data-factor\]'\)[\s\S]*?applySpeedFactor\(btn\.dataset\.factor\)/);
  // 会话恢复兼容倍速低值（宽 clamp）；手动输入 commitBpmInput 仍走默认 clampBpm
  assert.match(template, /currentBpm = clampSpeedBpm\(session\.bpm\);/);
  assert.match(template, /function commitBpmInput\(\) \{[\s\S]*?setBpm\(raw\);/);
});

test('1d-b：双轨音量/音色归音轨面板，每轨绝对音量默认 60；更多面板旧音色/音量区块与 A/B 胶囊入口已移除', () => {
  // 旧单/双轨骨架函数已移除：双轨判断统一基于可见轨索引集合
  assert.ok(!/function isPairView\(\)/.test(template));
  assert.ok(!/function isMultiTrackScore\(\)/.test(template));
  assert.ok(!/function switchTrack\(/.test(template));
  assert.ok(!/function setViewMode\(/.test(template));
  assert.match(template, /visibleIndexes \|\| \[\]\)\.length >= 2/);
  // 旧更多面板音色/音量区块与 A/B 胶囊入口不再存在
  assert.ok(!/id="voice-section"/.test(template));
  assert.ok(!/id="volume-section"/.test(template));
  assert.ok(!/id="pair-mix"/.test(template));
  // 每轨绝对音量默认 60：状态声明、新文件重置、非法值兜底三处一致
  assert.match(template, /const DEFAULT_PAIR_VOLUME = 60;/);
  assert.match(template, /let pairVolume = \[DEFAULT_PAIR_VOLUME, DEFAULT_PAIR_VOLUME\];/);
  assert.match(template, /pairVolume = \[DEFAULT_PAIR_VOLUME, DEFAULT_PAIR_VOLUME\];/);
  assert.match(template, /function clampPairVolume\(value\) \{\s*return clampTrackVolume\(value\);\s*\}/);
  // 每轨增益复用统一曲线 trackGainForVolume（绝对），再叠全局主电平系数 PLAYBACK_MASTER_LEVEL；旧的「相对总音量」平方推子已移除
  assert.match(template, /const PLAYBACK_MASTER_LEVEL = 0\.25;/);
  assert.match(template, /function trackVolumeGain\(percent\) \{\s*return trackGainForVolume\(percent\) \* PLAYBACK_MASTER_LEVEL;\s*\}/);
  assert.ok(!/Math\.pow\(value \/ 100, 2\)/.test(template), '不应再保留相对总音量推子曲线');
  // 发声统一经每轨 trackBus，noteBus 恒直通（gain=1），不再叠加全局主音量
  assert.match(template, /createAudioBus\(audioCtx, \{ volume: 1 \}\)/);
  assert.ok(!/function applyNoteVolume\(/.test(template));
  // 换谱 / 切视图后确保每轨总线已建并刷新推子
  assert.match(template, /function syncBusVolumeForView\(\) \{[\s\S]*?getTrackBus\(lane\);[\s\S]*?applyPairVolume\(lane, pairVolume\[lane\], true\)/);
  assert.match(template, /syncPairPanel\(\);[\s\S]*?maybeLandscapePairTip\(\);[\s\S]*?syncBusVolumeForView\(\);/);
  // 旧「相对总音量」gpMeta 用 schema 2 迁移：无标记回退新默认，落库统一打标
  assert.match(template, /const PAIR_VOLUME_SCHEMA = 2;/);
  assert.match(template, /Number\(record\.gpMeta\?\.pairVolSchema\) >= PAIR_VOLUME_SCHEMA\s*\? normalizePairVolume\(record\.gpMeta\?\.pairVolume\)\s*: \[DEFAULT_PAIR_VOLUME, DEFAULT_PAIR_VOLUME\]/);
  assert.match(template, /pairVolSchema: PAIR_VOLUME_SCHEMA,/);
  // 旧「相对总音量」文案移除；每轨独立音色宿主保留（长说明按产品化口径不进正式界面）
  assert.ok(!/轨音量相对「更多」里的总音量/.test(template), '旧相对音量文案应移除');
  assert.match(template, /data-pair-choice="\$\{index\}"/);
  // M/S 不再绑旧 viewMode==='pair' 门槛：单轨视图下面板轨行的 M/S 同样可切换
  assert.match(template, /function togglePairState\(action, trackIndex\) \{\s*if \(!currentTab\) return;/);
  assert.ok(!/currentViewMode/.test(template), '不应再残留 currentViewMode 旧模型');
});

test('1d-c：B2 显示模型 visibleTracks 接线——状态/落库/迁移/解耦遍历/按可见轨布局', () => {
  // 纯函数底座已接入页面脚本
  assert.match(template, /const \{[^}]*normalizeVisibleTracks[^}]*visibleTracksFromLegacy[^}]*isTrackAudible[^}]*\} = MODULES\['track-model\.js'\]/);
  // 状态声明：可见轨集合独立于旧 viewMode/trackIndex
  assert.match(template, /let visibleTracks = \[\];/);
  // 发声与显示解耦：基线恒为全部轨，谱面勾选只影响显示、不排除发声轨；M/S 过滤由 isTrackAudible 判定
  assert.match(template, /const allIndexes = \(currentTab\.fullScore\?\.tracks \|\| \[\]\)\.map\(\(_, i\) => i\);/);
  assert.match(template, /const baseIndexes = allIndexes;/);
  assert.match(template, /trackIndexes: baseIndexes/);
  // M/S 过滤下沉到调度器发声前逐条判定，播放中切 M/S 即时生效
  assert.match(template, /audibleCheck: \(index\) => isTrackAudible\(index, \{ mute: pairMute, solo: pairSolo \}\)/);
  // 落库统一写 visibleTracks 副本
  assert.match(template, /visibleTracks: \[\.\.\.visibleTracks\]/);
  // 载入迁移：新记录读 visibleTracks，旧记录由 viewMode/trackIndex 映射
  assert.match(template, /normalizeVisibleTracks\(record\.gpMeta\.visibleTracks, tracks\.length\)/);
  assert.match(template, /visibleTracksFromLegacy\(\{ viewMode: record\.gpMeta\?\.viewMode, trackIndex: record\.gpMeta\?\.trackIndex \?\? chosenTrack \}, tracks\.length\)/);
  // 布局按可见轨索引集合过滤（C2 追加 compact：横屏矮视口走紧凑档）
  assert.match(template, /layoutTabPair\(fullScore, \{ width, showChordDiagrams: true, trackIndexes: visibleIndexes, compact: compactLayout \}\)/);
  assert.match(template, /currentTab = \{[\s\S]*?visibleTracks: \[\.\.\.nextVisible\][\s\S]*?visibleIndexes,/);
});

test('1d-d：双轨谱默认 AB 同显；节拍器音量跟随最响可见轨（部分补偿，1.0–1.6）', () => {
  // 未传 visible 时默认前两轨同显（不再只取 A 轨），三轨以上仍不同屏
  assert.match(template, /: Array\.from\(\{ length: trackCount \}, \(_, i\) => i < 2\);/);
  // 载入记录：从未选择过可见轨（无 visibleTracks 也无 viewMode）时为 null，落到上面的默认
  assert.match(template, /const savedVisible = Array\.isArray\(record\.gpMeta\?\.visibleTracks\)[\s\S]*?: null\);/);
  // 节拍器独立总线：不进 trackBus，随最响可见且发声轨的增益比做平方根部分补偿
  assert.match(template, /const CLICK_FOLLOW = \{ min: 1, max: 1\.6, reference: trackVolumeGain\(DEFAULT_TRACK_VOLUME\) \};/);
  assert.match(template, /function clickLevelFactor\(\) \{[\s\S]*?Math\.sqrt\(maxGain \/ CLICK_FOLLOW\.reference\)[\s\S]*?Math\.min\(CLICK_FOLLOW\.max, Math\.max\(CLICK_FOLLOW\.min, ratio\)\)/);
  assert.match(template, /function getClickBus\(\) \{[\s\S]*?clickBus\.connect\(getMasterLimiter\(\)\)/);
  // click 接自己的联动总线；改音量时同步刷新电平
  assert.match(template, /gain\.connect\(getClickBus\(\) \|\| getMasterLimiter\(\)\)/);
  assert.match(template, /function applyPairVolume\(index, percent, immediate = false\) \{\s*const lane = index === 1 \? 1 : 0;\s*pairVolume\[lane\] = clampPairVolume\(percent\);\s*applyClickLevel\(immediate\);/);
  // 起播前强制同步一次，避免沿用上一首的旧联动值
  assert.match(template, /getClickBus\(\);\s*applyClickLevel\(true\);/);
});

console.log(`\nU6a: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
