// B7-c 演奏顺序：Score 的线性小节 → 实际演奏步骤。
// 这里只处理反复与弱起，不碰几何；播放线仍用 tab-timeline 的 locateTick 找坐标。

// 返回 { steps, totalTicks, issues }。
// step: { measure, measureIndex, pass, fromTick, toTick, playStartTick, playEndTick }
export function buildPlayPlan(score, { trackIndex = 0 } = {}) {
  const measures = score?.tracks?.[trackIndex]?.measures || [];
  const issues = [];
  if (!measures.length) return { steps: [], totalTicks: 0, issues };

  const pickupTicks = Number(score?.metadata?.pickup_ticks) || 0;
  const explicit = buildExplicitPlan(score?.metadata?.play_order, measures, pickupTicks, issues);
  if (explicit) return explicit;

  const repeatCount = clampRepeatCount(score?.metadata?.repeat_count, issues);
  const blocks = collectRepeatBlocks(measures, issues);
  const steps = [];
  let cursor = 0;

  blocks.forEach(({ start, end, endingStart, endingEnd }) => {
    // 反复块之前的小节只播一遍
    for (; cursor < start; cursor += 1) appendStep(steps, measures[cursor], 1, pickupTicks);

    for (let pass = 1; pass <= repeatCount; pass += 1) {
      for (let i = start; i <= end; i += 1) appendStep(steps, measures[i], pass, pickupTicks);
      if (endingStart !== null) {
        const ending = pass === 1 ? 1 : 2;
        for (let i = endingStart; i <= endingEnd; i += 1) {
          const measure = measures[i];
          if ((measure.ending || null) === ending) appendStep(steps, measure, pass, pickupTicks);
        }
      }
    }
    cursor = endingStart !== null ? endingEnd + 1 : end + 1;
  });

  for (; cursor < measures.length; cursor += 1) appendStep(steps, measures[cursor], 1, pickupTicks);
  return { steps, totalTicks: steps.length ? steps[steps.length - 1].playEndTick : 0, issues };
}

function buildExplicitPlan(order, measures, pickupTicks, issues) {
  if (!Array.isArray(order) || !order.length) return null;
  const steps = [];
  let invalid = false;
  order.forEach((entry, i) => {
    const index = Number(entry?.measure_index);
    if (!Number.isInteger(index) || index < 0 || index >= measures.length) {
      issues.push({ level: 'Error', code: 'play_order', message: `play_order[${i}] measure_index=${entry?.measure_index} 越界，已回退到反复解析` });
      invalid = true;
      return;
    }
    const pass = Number(entry?.pass);
    appendStep(steps, measures[index], Number.isInteger(pass) && pass > 0 ? pass : 1, pickupTicks);
  });
  if (invalid) return null;
  return { steps, totalTicks: steps.length ? steps[steps.length - 1].playEndTick : 0, issues };
}

function clampRepeatCount(raw, issues) {
  if (raw === undefined || raw === null || raw === '') return 2;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 2 || n > 4) {
    issues.push({ level: 'Error', code: 'repeat', message: `反复次数 ${raw} 非法，按 2 遍处理` });
    return 2;
  }
  return n;
}

function collectRepeatBlocks(measures, issues) {
  const blocks = [];
  let i = 0;
  while (i < measures.length) {
    if (!measures[i].repeat_start) { i += 1; continue; }
    const start = i;
    let end = -1;
    for (let j = start; j < measures.length; j += 1) {
      if (measures[j].repeat_start && j !== start) {
        issues.push({ level: 'Warning', code: 'repeat', message: '暂不支持嵌套反复，内层 |: 已忽略' });
        break;
      }
      if (measures[j].repeat_end) { end = j; break; }
    }
    if (end < 0) {
      issues.push({ level: 'Warning', code: 'repeat', message: '|: 找不到对应的 :|，该段按单遍处理' });
      blocks.push({ start, end: start, endingStart: null, endingEnd: null });
      i = start + 1;
      continue;
    }

    // 反复块之后紧邻的 1./2. 小节是房子；第一版把它们从线性段中摘出来。
    let endingStart = null;
    let endingEnd = null;
    let k = end + 1;
    while (k < measures.length && (measures[k].ending === 1 || measures[k].ending === 2)) {
      if (endingStart === null) endingStart = k;
      endingEnd = k;
      k += 1;
    }
    blocks.push({ start, end, endingStart, endingEnd });
    i = (endingEnd ?? end) + 1;
  }
  return blocks;
}

function appendStep(steps, measure, pass, pickupTicks) {
  const fromTick = stepStartTick(measure, pickupTicks);
  const toTick = Math.max(fromTick + 1, Number(measure.capacity) || 0);
  const playStartTick = steps.length ? steps[steps.length - 1].playEndTick : 0;
  const playEndTick = playStartTick + (toTick - fromTick);
  steps.push({
    measure,
    measureIndex: measure.index,
    pass,
    fromTick,
    toTick,
    playStartTick,
    playEndTick
  });
}

function stepStartTick(measure, pickupTicks) {
  if (measure?.is_pickup) {
    const capacity = Number(measure.capacity) || 0;
    return Math.max(0, capacity - pickupTicks);
  }
  return 0;
}

export function stepAtPlayTick(plan, playTick) {
  const steps = plan?.steps || [];
  if (!steps.length) return null;
  const tick = Math.max(0, Number(playTick) || 0);
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    if (tick < step.playEndTick || i === steps.length - 1) return step;
  }
  return steps[steps.length - 1];
}

export function playTickToScoreTick(plan, playTick) {
  const step = stepAtPlayTick(plan, playTick);
  if (!step) return 0;
  const local = Math.max(0, Math.min(step.toTick - step.fromTick, (Number(playTick) || 0) - step.playStartTick));
  return (Number(step.measure.start_tick) || 0) + step.fromTick + local;
}
