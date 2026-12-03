// 调弦展示：把内部 MIDI 调弦转成弦名、常见特殊调弦类型。
// strings 按“高弦 → 低弦”存，与内部 Score / audio-scheduler 的弦号 1..6 一致。

export const STANDARD_TUNING = [64, 59, 55, 50, 45, 40];

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const TUNING_PRESETS = [
  { name: 'Standard', strings: STANDARD_TUNING },
  { name: 'Drop D', strings: [64, 59, 55, 50, 45, 38] },
  { name: 'Eb Standard', strings: [63, 58, 54, 49, 44, 39] },
  { name: 'D Standard', strings: [62, 57, 53, 48, 43, 38] },
  { name: 'Drop C#', strings: [63, 58, 54, 49, 44, 37] },
  { name: 'Drop C', strings: [62, 57, 53, 48, 43, 36] },
  { name: 'Open G', strings: [62, 59, 55, 50, 43, 38] },
  { name: 'Open D', strings: [62, 57, 54, 50, 45, 38] },
  { name: 'DADGAD', strings: [62, 57, 55, 50, 45, 38] },
  { name: 'Open E', strings: [64, 59, 56, 52, 47, 40] },
  { name: 'Open C', strings: [60, 55, 52, 48, 43, 36] },
  { name: 'Open B', strings: [59, 54, 51, 47, 42, 35] }
];

export function normalizeTuning(strings) {
  if (!Array.isArray(strings) || strings.length !== 6) return STANDARD_TUNING.slice();
  return strings.map((value) => {
    const midi = Math.round(Number(value));
    return Number.isFinite(midi) ? Math.max(0, Math.min(127, midi)) : 0;
  });
}

export function midiNoteName(midi) {
  const value = Math.round(Number(midi));
  if (!Number.isFinite(value) || value < 0 || value > 127) return '?';
  return NOTE_NAMES[value % 12];
}

// 返回 1..6 弦号 → 弦名；高音弦用 lowercase e，其余用大写音名。
export function stringLabelsForTuning(strings) {
  const tuning = normalizeTuning(strings);
  const labels = {};
  for (let i = 0; i < tuning.length; i += 1) {
    const stringNo = i + 1;
    const name = midiNoteName(tuning[i]);
    labels[stringNo] = stringNo === 1 ? name.toLowerCase() : name;
  }
  return labels;
}

// 已知特殊调弦返回名称；Standard 返回 'Standard'；未知返回 null。
export function identifyTuning(strings) {
  const tuning = normalizeTuning(strings);
  const preset = TUNING_PRESETS.find((entry) => entry.strings.every((value, index) => value === tuning[index]));
  return preset ? preset.name : null;
}

// 谱面展示用：显式 tuning.name 优先，其次识别常见类型；未知返回空。
export function tuningDisplayName(strings, explicitName = '') {
  if (explicitName) return explicitName;
  const name = identifyTuning(strings);
  return name && name !== 'Standard' ? name : '';
}
