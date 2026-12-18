// P3 音频：从 Score 生成 click / 单音 / 扫弦展开后的演奏事件，并按 AudioContext 时间窗口排程。
// 纯逻辑（buildAudioEvents / AudioScheduler）不依赖 DOM；createClick / createNote 由页面注入。

import { PPQ } from './model.js';
import { tickToSeconds } from './tab-timeline.js';

const EPSILON = 1e-6;
// 起音聚合容差：同一时刻起音的音符串一起算一次起音（调度里会有几毫秒的取整误差）。
const ATTACK_EPSILON = 0.002;
const DEFAULT_TUNING = [64, 59, 55, 50, 45, 40]; // 1 弦到 6 弦，标准定弦
const STRUM_STEP_SECONDS = 0.018; // 相邻弦 18 ms：手机上比 12 ms 更容易听出扫弦方向
const ARPEGGIO_STEP_SECONDS = 0.06; // 琶音逐音 60 ms，明显慢于扫弦，仍落在同一拍内
// S5-A7b：琶音共享尾巴的绝对上限。再长就会盖到下一拍的和弦上，反而糊成一片。
const ARPEGGIO_TAIL_MAX_SECONDS = 4;
const STRUM_LEVEL_SWING = 0.1; // 起手弦略强、收尾弦略弱，强化方向感

// 每拍一个 click；第一拍重音。拍长按所在小节的拍号分母计算：4/4 → 480 tick，6/8 → 240 tick。
export function buildClickEvents(score, { trackIndex = 0 } = {}) {
  const measures = score?.tracks?.[trackIndex]?.measures || [];
  const fallback = score?.metadata?.time_signature || { numerator: 4, denominator: 4 };
  const events = [];

  measures.forEach((measure) => {
    const timeSignature = measure.time_signature || fallback;
    const denominator = Number(timeSignature.denominator) || 4;
    const beatTicks = Math.max(1, Math.round((PPQ * 4) / denominator));
    const capacity = Number(measure.capacity) || 0;
    const start = Number(measure.start_tick) || 0;
    // 旧谱面没有 measure.time_signature，按容量反推拍数，兼容 3/4、6/8 的短小节。
    const capacityBeats = Math.max(1, Math.round(capacity / beatTicks));
    const numerator = measure.time_signature
      ? Math.max(1, Number(timeSignature.numerator) || capacityBeats)
      : capacityBeats;
    for (let beat = 0, tick = start; beat < numerator && tick < start + capacity; beat += 1, tick += beatTicks) {
      events.push({
        tick,
        beat,
        measureIndex: measure.index,
        accent: beat === 0,
        role: 'click',
        velocity: beat === 0 ? 1 : 0.7
      });
    }
  });

  return events;
}

// 弦号 + 品数 → MIDI。1 弦为高音 e，6 弦为低音 E；非法输入返回 null。
export function midiForNote(stringNo, fretValue, tuning = DEFAULT_TUNING) {
  const string = Number(stringNo);
  if (fretValue == null || fretValue === '') return null;
  const fret = Number(fretValue);
  if (!Number.isInteger(string) || string < 1 || string > 6) return null;
  if (!Number.isFinite(fret) || fret < 0 || fret > 24) return null;
  const base = Number(tuning?.[string - 1]);
  if (!Number.isFinite(base)) return null;
  const midi = base + Math.round(fret);
  return midi >= 0 && midi <= 127 ? midi : null;
}

// 只把有明确品数的 note / pluck 变成单音；x、闷音、泛音、裸拨弦先不发声。
// 连音（tie / h / p / slide）只让第一次拨弦发声，后续音被并入同一条发声事件：
// - tie 延长时值，不重新拨弦；
// - 击弦 / 勾弦在目标 tick 改音高，不重新拨弦；
// - 滑音从源音 tick 起连续滑到目标音高，目标音不重新拨弦。
export function buildNoteEvents(score, { loopStartTick = null, trackIndex = 0 } = {}) {
  const track = score?.tracks?.[trackIndex];
  const measures = track?.measures || [];
  const tuning = Array.isArray(track?.tuning?.strings) ? track.tuning.strings : DEFAULT_TUNING;
  const tempo = Number(score?.metadata?.tempo_bpm) || 90;
  const notes = collectNoteHeads(measures, tuning);
  if (!notes.length) return [];

  const byKey = new Map(notes.map((note) => [note.key, note]));
  const ties = collectTieLinks(measures, notes, byKey, loopStartTick);
  const legatos = collectLegatoLinks(notes, byKey, ties.suppressed, loopStartTick);
  const suppressed = new Set([...ties.suppressed, ...legatos.suppressed]);
  const claimed = new Set();
  const events = [];

  // S3-A10b：装饰音必须先于 tie / legato 合并独立成事件。
  // 宿主音被并进前一个音时（典型是「空弦 → 2 品」击弦：主音整条不再单独发声），
  // 主循环会在合并分支 continue，宿主音的 grace 修饰就再也读不到，装饰音会被静默丢弃。
  // 真实演奏是「空弦再拨一下，然后击弦到 2 品」，所以这里对每个带 grace 的音无条件发一次拨弦。
  for (const note of notes) {
    const grace = modifierOf(note, 'grace');
    if (!grace) continue;
    for (const graceEvent of buildGraceEvents(note, grace, tempo)) events.push(graceEvent);
  }

  // Let Ring 只延到同弦下一次起音或本小节末，取更早者；不跨过下一次拨弦。
  const byString = new Map();
  for (const note of notes) {
    if (!byString.has(note.string)) byString.set(note.string, []);
    byString.get(note.string).push(note);
  }
  for (const list of byString.values()) {
    for (let index = 0; index < list.length; index += 1) {
      list[index].nextOnsetTick = list[index + 1]?.tick ?? null;
    }
  }

  for (const note of notes) {
    if (suppressed.has(note.key) || claimed.has(note.key)) continue;
    const accented = note.modifiers.some((mod) => mod.accent);
    const palmMute = Boolean(note.palmMute);
    const cut = Boolean(note.cut);
    const ghost = Boolean(note.ghost);
    const slideIn = modifierOf(note, 'slideIn');
    const bend = modifierOf(note, 'bend');
    const bendSeconds = eventSeconds(note.duration, tempo, { palmMute, cut });
    // S3-A1 推弦三口径：
    // · 预推弦（BendOffset 0 且已经到音高）：起音直接落在目标音高，没有 glide；
    // · 推高：起音是原音高，120–200 ms 的指数 glide 上去，并在起点补一记极短拨片噪声；
    // · 释放：从推高后的音高回落到目标，100–180 ms，音量同步下行。
    // 60–120 ms 那档在试听台上听着像击弦（音高几乎是一步跳过去的），推弦的手感要更「顶」更慢。
    let prevSemitones = 0;
    const bendPlan = (bend?.points || [])
      .map((point, index) => {
        const semitones = Number(point.semitones) || 0;
        const at = Math.max(0, Number(point.at) || 0);
        const attack = index === 0 && at === 0;
        const prebend = attack && semitones !== 0;
        const kind = prebend ? 'prebend' : semitones < prevSemitones ? 'release' : 'bend';
        const glide = kind === 'release'
          ? Math.min(0.18, Math.max(0.1, bendSeconds * 0.22))
          : Math.min(0.2, Math.max(0.12, bendSeconds * 0.3));
        const delta = Math.abs(semitones - prevSemitones);
        prevSemitones = semitones;
        // 音高没变的点（连续两个 same 值）不产生动作，否则会多排一条原地滑音。
        if (!prebend && delta === 0) return null;
        return {
          atSeconds: Math.min(bendSeconds * 0.999, at * bendSeconds),
          kind,
          mode: prebend || (attack && semitones === 0) ? 'step' : 'glide',
          glideSeconds: prebend ? 0 : glide,
          // 预推弦的起音就是一次正常拨弦，不再补噪声；只有推高才需要「指尖顶上去」的那一下。
          touch: kind === 'bend' && delta > 0 ? 'bend' : '',
          midi: note.midi + semitones
        };
      })
      .filter(Boolean);
    // 同一音上推弦与揉弦 / 震音冲突时推弦优先：推弦已有明确的音高轨迹，不再叠加别的音高计划。
    const trillMeta = modifierOf(note, 'trill');
    const trillFret = Number(trillMeta?.fret);
    const trillMidi = Number.isFinite(trillFret) ? note.midi - note.fret + Math.round(trillFret) : null;
    const trill = !bendPlan.length && Number.isFinite(trillMidi) && trillMidi !== note.midi
      ? {
        midi: trillMidi,
        periodTicks: Math.max(30, Number(trillMeta.period_ticks) || 120),
        maxChanges: Math.max(1, Math.min(32, Number(trillMeta.max_changes) || 16))
      }
      : null;
    // S3-A2：推弦与揉弦可以同时存在 —— 揉弦在 tone-lib 里会被推到「推弦落定」之后才起振，
    // 这里不再整条砍掉，否则「推到顶再揉」这种常见弹法永远听不到揉弦。
    const vibrato = trill ? null : modifierOf(note, 'vibrato');
    const event = {
      tick: note.tick,
      duration: note.duration,
      durationSeconds: bendSeconds,
      midi: note.midi,
      string: note.string,
      fret: note.fret,
      role: 'note',
      accent: accented,
      harmonic: Boolean(note.harmonic),
      harmonic_type: note.harmonicType || '',
      harmonic_fallback: Boolean(note.harmonicFallback),
      palm_mute: palmMute,
      cut,
      ghost,
      let_ring: Boolean(note.letRing),
      velocity: (accented ? 1.25 : 1) * (palmMute ? 0.55 : 1) * (cut ? 0.92 : 1) * (ghost ? 0.45 : 1),
      measureIndex: note.measureIndex,
      slideIn: slideIn ? { direction: slideIn.direction === 'above' ? 'above' : 'below' } : null,
      bends: bendPlan,
      trill,
      vibrato: vibrato
        ? {
          rate_hz: Number(vibrato.rate_hz) || 5.5,
          depth_cents: Number(vibrato.depth_cents) || 40,
          strength: vibrato.strength || ''
        }
        : null
    };
    let current = note;
    let endTick = note.tick + note.duration;
    const seen = new Set([note.key]);
    claimed.add(note.key);

    while (true) {
      const tieTarget = ties.next.get(current.key);
      if (tieTarget) {
        const target = byKey.get(tieTarget);
        if (!target || seen.has(target.key)) break;
        // 循环起点是 tie 目标时，源音不能把循环内的目标音并入上一遍。
        if (Number.isFinite(loopStartTick) && current.tick < loopStartTick && target.tick <= loopStartTick) break;
        seen.add(target.key);
        claimed.add(target.key);
        endTick = Math.max(endTick, target.tick + target.duration);
        event.tieExtended = true;
        current = target;
        continue;
      }

      const legato = legatos.next.get(current.key);
      if (legato) {
        const target = byKey.get(legato.targetKey);
        if (!target || seen.has(target.key)) break;
        seen.add(target.key);
        claimed.add(target.key);
        const gapSeconds = tickToSeconds(target.tick - current.tick, tempo);
        if (legato.type === 'slide') {
          const targetAt = tickToSeconds(target.tick - note.tick, tempo);
          // S4-A8：真实谱面量出来滑弦 glide 只有 20–33 ms（间隙的 7%–11%），听感上等于直接跳音。
          // 按间隙的 75% 给（夹在 50–260 ms、且不超过间隙的 90%），
          // 90 BPM 下二八分间隙 0.147 s → 约 110 ms，四分间隙 0.3 s → 约 225 ms。
          const glideSeconds = Math.min(
            Math.max(0.05, gapSeconds * 0.75),
            Math.min(0.26, gapSeconds * 0.9)
          );
          event.bends.push({
            atSeconds: Math.max(0, targetAt - glideSeconds),
            targetTicks: Math.max(1, target.tick - note.tick),
            gapTicks: Math.max(1, target.tick - current.tick),
            mode: 'glide',
            glideSeconds,
            midi: target.midi
          });
        } else {
          event.bends.push({
            atSeconds: tickToSeconds(target.tick - note.tick, tempo),
            targetTicks: Math.max(1, target.tick - note.tick),
            gapTicks: 0,
            mode: 'step',
            glideSeconds: 0,
            touch: legato.type,
            midi: target.midi
          });
        }
        endTick = Math.max(endTick, target.tick + target.duration);
        event.legato = true;
        current = target;
        continue;
      }
      break;
    }

    let letRingExtended = false;
    // A7a：非延音音最多响到「同弦下一音起音」或本小节末，再与 8 s 绝对上限取小。
    // tie / legato 走自己的合并逻辑，不能被这条截断。
    if (!event.tieExtended && !event.legato) {
      const sameString = Number.isFinite(note.nextOnsetTick) ? note.nextOnsetTick : null;
      const measureEnd = Number.isFinite(note.measureEnd) ? note.measureEnd : null;
      const limit = sameString == null ? measureEnd : (measureEnd == null ? sameString : Math.min(sameString, measureEnd));
      if (limit != null && limit > note.tick) endTick = Math.min(endTick, limit);
    }
    if (note.letRing) {
      const ringEnd = Math.min(note.measureEnd, note.nextOnsetTick ?? note.measureEnd);
      if (ringEnd > endTick) {
        endTick = ringEnd;
        letRingExtended = true;
      }
    }

    event.duration = Math.max(1, endTick - note.tick);
    event.durationSeconds = eventSeconds(event.duration, tempo, {
      palmMute: event.palm_mute,
      cut: event.cut,
      sustain: Boolean(event.tieExtended || event.legato || letRingExtended)
    });
    if (event.tieExtended || event.legato || letRingExtended) event.sustain = true;
    events.push(event);
  }

  // 装饰音是先于主循环批量入队的，这里按 tick 收一下顺序，保证排程与前后音一致。
  return events.sort((a, b) => a.tick - b.tick);
}

// 一个主音前可能有连续多个装饰音（如 3-h-5 的两个音），要按谱面顺序各发一次短音。
function buildGraceEvents(note, grace, tempo) {
  const list = Array.isArray(grace.notes) && grace.notes.length ? grace.notes : [grace];
  const span = Math.max(15, Number(grace.lead_ticks) || 60);
  const step = Math.max(8, Math.floor(span / list.length));
  return list
    .map((item, index) => buildGraceEvent(note, item, tempo, span - step * index, step))
    .filter(Boolean);
}

// 装饰音是主音前的短事件：只拨一次短音，不改写主音 tick，也不占用主音时值。
function buildGraceEvent(note, grace, tempo, offsetTicks = null, durationTicks = null) {
  const stringNo = Math.max(1, Math.min(6, Number(grace.string) || note.string));
  const fret = Number(grace.fret);
  const midi = midiForNote(stringNo, fret, Array.isArray(note.tuning) ? note.tuning : DEFAULT_TUNING);
  if (midi == null) return null;
  const span = Math.max(15, Number(grace.lead_ticks) || 60);
  const leadTicks = Math.max(8, Number(offsetTicks) || span);
  const duration = Math.max(8, Number(durationTicks) || Number(grace.duration_ticks) || leadTicks);
  return {
    tick: Math.max(0, note.tick - leadTicks),
    duration,
    durationSeconds: eventSeconds(duration, tempo, { grace: true }),
    midi,
    string: stringNo,
    fret,
    role: 'note',
    accent: false,
    harmonic: false,
    palm_mute: false,
    // S2-A10：装饰音不再带 cut（那会被压回 0.12 s），改走 grace 时长；力度收在 0.55–0.7，短但不虚。
    cut: false,
    ghost: false,
    let_ring: false,
    velocity: Math.max(0.55, Math.min(0.7, Number(grace.velocity) || 0.6)),
    measureIndex: note.measureIndex,
    slideIn: null,
    bends: [],
    trill: null,
    vibrato: null,
    grace: true
  };
}

function eventSeconds(ticks, tempo, { palmMute = false, cut = false, grace = false, sustain = false } = {}) {
  const seconds = Math.max(0.08, tickToSeconds(ticks, tempo));
  if (sustain) return seconds;
  // A7a：非延音音不再有 0.5 s 全局上限，只保留 cut / palm_mute 的短促处理，另留 8 s 绝对上限。
  // S2-A10：装饰音单独一档，时长只由速度决定（0.18–0.25 s 的档位），不再跟着谱面符值抖动 ——
  // 同一首曲子里 16 分和 32 分的倚音都该是同一种「拨一下」的手感，符值只决定它落在主音前多远。
  if (grace) return Math.max(GRACE_MIN_SECONDS, graceCapSeconds(tempo));
  const cap = cut ? 0.12 : palmMute ? 0.18 : 8;
  return Math.min(cap, seconds);
}

// S2-A10：≤70 BPM 给 0.25 s（倚音还占得住拍子），≥120 BPM 给 0.18 s（不被主音吞掉），中间线性过渡。
const GRACE_MIN_SECONDS = 0.18;
export const GRACE_LONG_SECONDS = 0.25;
// 震音周期倍数：1 = 按谱面 ticks 原速（120 BPM 下 16 次/秒），1.25 = 放慢到约 12.8 次/秒。
export const TREMOLO_PERIOD_SCALE = 1.25;
export function graceCapSeconds(tempo) {
  const bpm = Number(tempo) > 0 ? Number(tempo) : 120;
  if (bpm <= 70) return GRACE_LONG_SECONDS;
  if (bpm >= 120) return GRACE_MIN_SECONDS;
  const ratio = (bpm - 70) / 50;
  return Number((GRACE_LONG_SECONDS - ratio * (GRACE_LONG_SECONDS - GRACE_MIN_SECONDS)).toFixed(3));
}

// 事件按 tick 存储，排程时再按当前 tempo 换算秒。循环加速后每种技巧的
// 目标时间与滑音窗口都会重算，不会沿用上一遍的秒数。
export function materializeEventForTempo(event, tempo, { loopEndTick = null } = {}) {
  if (!event || event.role !== 'note') return event;
  let durationSeconds = eventSeconds(event.duration, tempo, {
    palmMute: event.palm_mute,
    cut: event.cut,
    grace: Boolean(event.grace),
    sustain: Boolean(event.sustain)
  });
  // S5-A7b：琶音的共享尾巴也按 ticks 重算 —— 循环加速后每个音仍要收到同一个时刻，
  // 否则同一串音里靠前的那个先响完，阶梯又回来了。
  if (event.arpeggio && Number(event.arpeggioTailTicks) > 0) {
    const tailSeconds = Math.min(
      ARPEGGIO_TAIL_MAX_SECONDS,
      Math.max(
        tickToSeconds(event.arpeggioTailTicks, tempo),
        (Number(event.arpeggioLastOffset) || 0) + 0.25
      )
    );
    durationSeconds = Math.max(0.08, tailSeconds - (Number(event.offsetSeconds) || 0));
  }
  if (
    Number.isFinite(loopEndTick) &&
    loopEndTick > event.tick
  ) {
    const remain = tickToSeconds(loopEndTick - event.tick, tempo);
    durationSeconds = Math.min(durationSeconds, Math.max(0.02, remain));
  }

  const bends = (Array.isArray(event.bends) ? event.bends : []).map((bend) => {
    const targetAt = Number.isFinite(bend.targetTicks)
      ? tickToSeconds(bend.targetTicks, tempo)
      : Math.max(0, Number(bend.atSeconds) || 0);
    // S3-A1 推弦要按当前 tempo 重算 glide（循环加速后不能沿用旧秒数）。
    if (bend.kind) {
      const base = durationSeconds * (bend.kind === 'release' ? 0.22 : 0.3);
      const glideSeconds = bend.kind === 'prebend'
        ? 0
        : bend.kind === 'release'
          ? Math.min(0.18, Math.max(0.1, base))
          : Math.min(0.2, Math.max(0.12, base));
      return { ...bend, atSeconds: targetAt, glideSeconds };
    }
    if (bend.mode === 'glide' && Number.isFinite(bend.gapTicks) && bend.gapTicks > 0) {
      const gapSeconds = tickToSeconds(bend.gapTicks, tempo);
      const glideSeconds = Math.min(
        Math.max(0.05, gapSeconds * 0.75),
        Math.min(0.26, gapSeconds * 0.9)
      );
      return {
        ...bend,
        atSeconds: Math.max(0, targetAt - glideSeconds),
        glideSeconds
      };
    }
    return {
      ...bend,
      atSeconds: targetAt,
      glideSeconds: 0
    };
  }).filter((bend) => bend.atSeconds < durationSeconds);

  // 震音周期整体放慢 25%：GPIF 的 period_ticks 按 32 分音符算，120 BPM 下是 16 次/秒，
  // 比真人 tremolo 偏密，听感像机器打点。1.25 之后约 12.8 次/秒（0.078 s），进自然区间。
  const trillPeriod = Math.max(0.04, tickToSeconds(Math.max(30, Number(event.trill?.periodTicks) || 120), tempo) * TREMOLO_PERIOD_SCALE);
  const trill = event.trill
    ? {
      midi: event.trill.midi,
      periodSeconds: trillPeriod,
      changes: Math.min(
        Math.max(1, Number(event.trill.maxChanges) || 16),
        Math.max(0, Math.floor((durationSeconds + 1e-6) / trillPeriod))
      )
    }
    : null;

  return { ...event, durationSeconds, bends, trill };
}

function collectNoteHeads(measures, tuning) {
  const notes = [];
  measures.forEach((measure) => {
    const start = Number(measure.start_tick) || 0;
    const measureEnd = start + (Number(measure.capacity) || 0);
    (measure.items || []).forEach((item) => {
      const kind = item?.kind;
      if (!kind || typeof kind !== 'object') return;
      const name = Object.keys(kind)[0];
      if (name !== 'note' && name !== 'pluck') return;
      const body = kind[name] || {};
      const fret = numericFret(body.fret);
      if (fret == null) return;
      const stringNo = Number(body.string);
      const harmonicInfo = body.fret?.harmonic;
      const harmonic = harmonicInfo !== undefined && harmonicInfo !== null;
      let midi = midiForNote(stringNo, fret, tuning);
      if (midi == null) return;
      // S2-A6：自然泛音也带上谐波音高；人工 / pinch 用 GP 的实际音高或触弦点补八度。
      if (harmonic && typeof harmonicInfo === 'object' && Number.isFinite(harmonicInfo.midi)) {
        midi = harmonicInfo.midi;
      }
      const tick = start + (Number(item.tick) || 0);
      notes.push({
        key: noteKey({ tick, string: stringNo }),
        tick,
        duration: Math.max(1, Number(item.duration) || 1),
        midi,
        string: stringNo,
        fret,
        harmonic,
        harmonicType: typeof harmonicInfo === 'object' ? harmonicInfo.type : 'natural',
        harmonicFallback: typeof harmonicInfo === 'object' && Boolean(harmonicInfo.fallback),
        palmMute: Boolean(body.fret?.palm_muted),
        cut: (item.modifiers || []).some((modifier) => modifier.cut),
        letRing: Boolean(body.fret?.let_ring),
        ghost: Boolean(body.fret?.ghost),
        measureIndex: measure.index,
        measureEnd,
        tuning,
        modifiers: Array.isArray(item.modifiers) ? item.modifiers : []
      });
    });
  });
  return notes.sort((a, b) => a.tick - b.tick || a.string - b.string);
}

function collectTieLinks(measures, notes, byKey, loopStartTick = null) {
  const next = new Map();
  const notesAt = new Map();
  for (const note of notes) {
    if (!notesAt.has(note.tick)) notesAt.set(note.tick, []);
    notesAt.get(note.tick).push(note);
  }

  measures.forEach((measure) => {
    const start = Number(measure.start_tick) || 0;
    (measure.items || []).forEach((item) => {
      const tie = item?.kind?.tie;
      if (!tie) return;
      const fromTick = start + (Number(tie.from_tick) || 0);
      const targetTick = start + (Number(item.tick) || 0);
      let stringNo = Number(tie.string);
      if (!Number.isInteger(stringNo)) {
        const sources = notesAt.get(fromTick) || [];
        const targets = notesAt.get(targetTick) || [];
        if (sources.length === 1) stringNo = sources[0].string;
        else if (targets.length === 1) stringNo = targets[0].string;
      }
      if (!Number.isInteger(stringNo)) return;
      const sourceKey = noteKey({ tick: fromTick, string: stringNo });
      const targetKey = noteKey({ tick: targetTick, string: stringNo });
      if (!byKey.has(sourceKey) || !byKey.has(targetKey)) return;
      if (!next.has(sourceKey)) next.set(sourceKey, targetKey);
    });
  });

  // 只压掉“能从某个未被 tie 指向的源音走到”的目标音。没有源音的孤儿目标
  // 宁可照常发声，也不要因为一条断链被静音。
  const targets = new Set(next.values());
  const suppressed = new Set();
  for (const [sourceKey, targetKey] of next) {
    if (targets.has(sourceKey)) continue;
    let cursor = targetKey;
    let guard = 0;
    while (cursor && guard < 128 && !suppressed.has(cursor)) {
      suppressed.add(cursor);
      cursor = next.get(cursor) || null;
      guard += 1;
    }
  }

  // 循环从 tie 目标起播时，目标音必须重新起音，不能因源音在循环外被静音。
  if (Number.isFinite(loopStartTick)) {
    for (const targetKey of next.values()) {
      const target = byKey.get(targetKey);
      if (target && target.tick === loopStartTick) suppressed.delete(targetKey);
    }
  }

  return { next, suppressed };
}

function collectLegatoLinks(notes, byKey, tieSuppressed, loopStartTick = null) {
  const next = new Map();
  const suppressed = new Set();
  const byString = new Map();
  for (const note of notes) {
    if (!byString.has(note.string)) byString.set(note.string, []);
    byString.get(note.string).push(note);
  }
  for (const group of byString.values()) group.sort((a, b) => a.tick - b.tick);

  for (const note of notes) {
    const slide = modifierOf(note, 'slide');
    const hammer = modifierOf(note, 'hammer');
    const pull = modifierOf(note, 'pull');
    const type = slide ? 'slide' : hammer ? 'hammer' : pull ? 'pull' : null;
    if (!type) continue;
    const body = type === 'slide' ? slide : type === 'hammer' ? hammer : pull;
    const wanted = type === 'slide' ? body?.to_fret : body?.target_fret;
    if (!Number.isFinite(Number(wanted))) continue;

    let target = null;
    const targetTick = Number(body?.target_tick);
    if (Number.isFinite(targetTick)) {
      const targetString = Number(body?.target_string) || note.string;
      target = byKey.get(noteKey({ tick: targetTick, string: targetString })) || null;
    } else {
      const group = byString.get(note.string) || [];
      target = group.find((candidate) => candidate.tick > note.tick) || null;
    }
    if (!target || target.fret !== Number(wanted)) continue;
    if (tieSuppressed.has(target.key)) continue;
    // 循环起点上的目标音独立起音，不能继续被循环外的源音“连”掉。
    if (Number.isFinite(loopStartTick) && target.tick <= loopStartTick) continue;
    if (!next.has(note.key)) {
      next.set(note.key, { targetKey: target.key, type });
      suppressed.add(target.key);
    }
  }
  return { next, suppressed };
}

function modifierOf(note, name) {
  for (const modifier of note.modifiers) {
    if (modifier && typeof modifier === 'object' && modifier[name]) return modifier[name];
  }
  return null;
}

function numericFret(fret) {
  if (typeof fret === 'number' && Number.isFinite(fret)) {
    return validFret(fret);
  }
  if (fret && typeof fret === 'object') {
    // 泛音对象仍以停指品数作为谱面 / 调度基准；实际音高在 collectNoteHeads 里覆盖。
    // palm_muted 仍带 fret，不能被当成死音。
    if (Number.isFinite(fret.fret)) return validFret(fret.fret);
    if (typeof fret.harmonic === 'number' && Number.isFinite(fret.harmonic)) return validFret(fret.harmonic);
    if (fret.harmonic && typeof fret.harmonic === 'object' && Number.isFinite(fret.harmonic.fret)) {
      return validFret(fret.harmonic.fret);
    }
  }
  return null;
}

function validFret(value) {
  const fret = Math.round(Number(value));
  return fret >= 0 && fret <= 24 ? fret : null;
}

// P3-c：把同一 tick 的 note/pluck 按扫弦方向串起来，相邻弦 18 ms。
// 起手弦略强、收尾弦略弱，只改变起音顺序与力度轮廓，不改变音色。
// 没有实际发声弦的 strum 不生成事件。
export function buildStrumEvents(score, options = {}) {
  const base = buildNoteEvents(score, options);
  return collectStrumEvents(score, base, options.trackIndex ?? 0).events;
}

// P3-c 的演奏事件：普通单音 + 扫弦展开后的单音；被 strum 覆盖的原始 note 不再重复发声。
export function buildPerformanceEvents(score, options = {}) {
  const base = buildNoteEvents(score, options);
  const { events: strums, covered } = collectStrumEvents(score, base, options.trackIndex ?? 0);
  const notes = base.filter((event) => !covered.has(noteKey(event)));
  return [...notes, ...strums].sort(compareNoteEvent);
}

function collectStrumEvents(score, baseEvents, trackIndex = 0) {
  const measures = score?.tracks?.[trackIndex]?.measures || [];
  const tempo = Number(score?.metadata?.tempo_bpm) || 90;
  const byTick = new Map();
  for (const event of baseEvents) {
    if (!byTick.has(event.tick)) byTick.set(event.tick, []);
    byTick.get(event.tick).push(event);
  }

  const events = [];
  const covered = new Set();
  const seenTicks = new Set();
  measures.forEach((measure) => {
    const start = Number(measure.start_tick) || 0;
    (measure.items || []).forEach((item) => {
      const kind = item?.kind;
      if (!kind || typeof kind !== 'object') return;
      const name = Object.keys(kind)[0];
      if (name !== 'strum') return;
      const tick = start + (Number(item.tick) || 0);
      if (seenTicks.has(tick)) return;
      seenTicks.add(tick);

      const strum = kind.strum || {};
      const technique = strum.technique === 'arpeggio' ? 'arpeggio' : 'brush';
      const range = strumRangeOf(strum.strings);
      const candidates = (byTick.get(tick) || []).filter((event) => (
        event.string >= range.min && event.string <= range.max
      ));
      if (!candidates.length) return;

      const direction = strum.direction === 'Up' ? 1 : -1;
      const stepSeconds = technique === 'arpeggio' ? ARPEGGIO_STEP_SECONDS : STRUM_STEP_SECONDS;
      const levelSwing = technique === 'arpeggio' ? 0 : STRUM_LEVEL_SWING;
      const palmMuted = candidates.every((event) => event.palm_mute);
      const cut = candidates.every((event) => event.cut);
      const baseVelocity = (strum.accent ? 1.25 : 1) * (palmMuted ? 0.55 : 1) * (cut ? 0.92 : 1);
      candidates.sort((a, b) => direction * (a.string - b.string));
      const span = Math.max(1, candidates.length - 1);
      // S5-A7b：琶音不再「每个音各自截到 0.5 s」。旧口径 5–6 个音错开 60 ms、各自 0.5 s，
      // 收尾就成了一条 0.5–0.8 s 的阶梯，听感是几个孤立单音先后熄灭。
      // 现在取「各音自然时值（同弦下一音 / 小节末）里最晚的那个落点」当整串音的共同尾巴，
      // 每个音各自响到那一刻再一起收 —— 叠成一个和弦，而不是一串分家的单音。
      const tailTicks = technique === 'arpeggio'
        ? Math.max(1, ...candidates.map((event) => Number(event.duration) || 1))
        : 0;
      // 步长本身也是尾巴长度的一部分：谱面把琶音写成很短的符值时（比如四分音符），
      // 最后一个音至少也要响过自己 0.25 s，否则「共享尾巴」在快歌里又会塌成阶梯。
      const lastOffset = Math.max(0, candidates.length - 1) * stepSeconds;
      const tailSeconds = technique === 'arpeggio'
        ? Math.min(
          ARPEGGIO_TAIL_MAX_SECONDS,
          Math.max(tickToSeconds(tailTicks, tempo), lastOffset + 0.25)
        )
        : 0;
      candidates.forEach((event, index) => {
        covered.add(noteKey(event));
        const levelTaper = candidates.length > 1
          ? 1 + levelSwing / 2 - levelSwing * (index / span)
          : 1;
        const offsetSeconds = index * stepSeconds;
        const cappedSeconds = Math.min(event.durationSeconds, cut ? 0.12 : palmMuted ? 0.18 : 0.5);
        // 尾巴按 ticks 存（arpeggioTailTicks），循环加速后由 materializeEventForTempo 重算，
        // 不会把上一遍的秒数带进下一遍。
        const ringSeconds = Math.max(0.08, tailSeconds - offsetSeconds);
        events.push({
          ...event,
          technique,
          strum: technique === 'brush',
          arpeggio: technique === 'arpeggio',
          arpeggioTailTicks: tailTicks,
          arpeggioLastOffset: lastOffset,
          accent: Boolean(strum.accent),
          palm_mute: palmMuted,
          cut,
          offsetSeconds,
          durationSeconds: technique === 'arpeggio' ? ringSeconds : cappedSeconds,
          sustain: technique === 'arpeggio' ? true : Boolean(event.sustain),
          velocity: baseVelocity * levelTaper
        });
      });
    });
  });
  return { events, covered };
}

function strumRangeOf(strings) {
  const from = Number(strings?.from);
  const to = Number(strings?.to);
  if (!Number.isInteger(from) || !Number.isInteger(to)) return { min: 1, max: 6 };
  return { min: Math.min(from, to), max: Math.max(from, to) };
}

function noteKey(event) {
  return `${event.tick}:${event.string}`;
}

function compareNoteEvent(a, b) {
  return (
    a.tick - b.tick ||
    (Number(a.offsetSeconds) || 0) - (Number(b.offsetSeconds) || 0) ||
    (a.string || 0) - (b.string || 0)
  );
}

// P3 的统一事件表：click 与演奏事件按 tick 合并；同一 tick 先 click、再按扫弦/弦号排单音。
// M19：trackIndexes 可同时生成两条轨的演奏事件；每个音符事件带 trackIndex / capo，页面按轨静音、独奏。
export function buildAudioEvents(score, options = {}) {
  const {
    click = true,
    notes = true,
    playPlan = null,
    loopStartScoreTick = null,
    trackIndex = 0,
    trackIndexes = null
  } = options;
  const indexes = (Array.isArray(trackIndexes) ? trackIndexes : [trackIndex])
    .map((value) => Number(value))
    .filter((value, position, list) => Number.isInteger(value) && value >= 0 && list.indexOf(value) === position);
  const primary = indexes[0] ?? 0;
  const events = [];
  if (click) events.push(...buildClickEvents(score, { trackIndex: primary }));
  if (notes) {
    for (const index of indexes) {
      const trackEvents = buildPerformanceEvents(score, { ...options, trackIndex: index, loopStartTick: loopStartScoreTick });
      const capo = Number(score?.tracks?.[index]?.capo) || 0;
      trackEvents.forEach((event) => {
        event.trackIndex = index;
        event.track = index;
        // 单轨仍由页面的全局变调夹控制；同屏才按每轨自己的 capo 移调。
        if (indexes.length > 1) event.capo = capo;
      });
      events.push(...trackEvents);
    }
  }
  const rank = (event) => (event.role === 'note' ? 1 : 0);
  const ranked = events.sort((a, b) => (
    a.tick - b.tick ||
    rank(a) - rank(b) ||
    (Number(a.offsetSeconds) || 0) - (Number(b.offsetSeconds) || 0) ||
    (a.trackIndex || 0) - (b.trackIndex || 0) ||
    (a.string || 0) - (b.string || 0)
  ));
  return playPlan?.steps?.length ? remapForPlayPlan(ranked, playPlan) : ranked;
}

function remapForPlayPlan(events, plan) {
  const out = [];
  plan.steps.forEach((step, stepIndex) => {
    const measureStart = Number(step.measure.start_tick) || 0;
    const scoreStart = measureStart + step.fromTick;
    const scoreEnd = measureStart + step.toTick;
    events.forEach((event) => {
      if (event.tick < scoreStart || event.tick >= scoreEnd) return;
      out.push({
        ...event,
        tick: step.playStartTick + (event.tick - scoreStart),
        scoreTick: event.tick,
        stepIndex,
        pass: step.pass
      });
    });
  });
  return out.sort((a, b) => (
    a.tick - b.tick ||
    (a.role === 'note' ? 1 : 0) - (b.role === 'note' ? 1 : 0) ||
    (Number(a.offsetSeconds) || 0) - (Number(b.offsetSeconds) || 0) ||
    (a.string || 0) - (b.string || 0)
  ));
}

// 从 index 起找第一个 tick >= target；事件按 tick 升序。
export function firstEventAtOrAfter(events, targetTick) {
  let low = 0;
  let high = events.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (events[mid].tick < targetTick) low = mid + 1;
    else high = mid;
  }
  return low;
}

// 按 currentTime 的窗口排程。页面每 25 ms 调一次 pump；这里不持有计时器。
export class AudioScheduler {
  constructor({
    context,
    events,
    tempo,
    createClick,
    createNote,
    scheduleAheadMs = 100,
    loop = null,
    onLoopBoundary = null,
    audibleCheck = null
  }) {
    this.context = context;
    this.events = events || [];
    this.tempo = Number(tempo) || 90;
    this.createClick = createClick;
    this.createNote = createNote;
    this.audibleCheck = typeof audibleCheck === 'function' ? audibleCheck : null;
    this.scheduleAhead = Math.max(0, Number(scheduleAheadMs) || 0) / 1000;
    this.loop = normalizeLoop(loop);
    this.onLoopBoundary = typeof onLoopBoundary === 'function' ? onLoopBoundary : null;
    this.nextTempo = null;
    this.nextIndex = 0;
    this.startedAt = 0;
    this.running = false;
    this.sources = new Set();
    this.scheduled = [];
  }

  // 下一遍循环开始时生效；本遍仍用当前 tempo 排完，避免边界切歌式断拍。
  setTempoForNextLoop(tempo) {
    const value = Number(tempo);
    if (!Number.isFinite(value) || value <= 0) return false;
    this.nextTempo = value;
    return true;
  }

  // atTime 是 fromTick 对应的 AudioContext 时刻（不是 tick=0 的时刻）。
  startAt(fromTick, atTime = this.context.currentTime) {
    let startTick = Number(fromTick) || 0;
    if (this.loop && (startTick < this.loop.startTick || startTick >= this.loop.endTick)) {
      startTick = this.loop.startTick;
    }
    const base = this.loop ? this.loop.startTick : 0;
    this.startedAt = (Number(atTime) || 0) - tickToSeconds(Math.max(0, startTick - base), this.tempo);
    this.nextIndex = firstEventAtOrAfter(this.events, startTick);
    this.running = true;
    this.pump(this.context.currentTime);
  }

  pump(now = this.context.currentTime) {
    if (!this.running) return [];
    const horizon = now + this.scheduleAhead;
    const out = [];
    const base = this.loop ? this.loop.startTick : 0;
    let guard = 0;

    while (guard < 16) {
      guard += 1;
      const loopSeconds = this.loop ? tickToSeconds(this.loop.length, this.tempo) : 0;

      while (this.nextIndex < this.events.length) {
        const event = this.events[this.nextIndex];
        const at = this.startedAt + tickToSeconds(event.tick - base, this.tempo) +
          (Number(event.offsetSeconds) || 0);
        if (at > horizon + EPSILON) break;
        this.nextIndex += 1;
        // M/S 实时过滤：发声前逐条判定可闻，不可闻轨不排（播放中切 M/S 即时生效）。
        if (event.role === 'note' && this.audibleCheck && !this.audibleCheck(Number(event.trackIndex) || 0)) continue;
        // 起播/恢复时，窗口内已经过去几十毫秒的拍点仍然补一声，但不补更早的。
        if (at < now - 0.02) continue;
        const when = Math.max(at, now + 0.003);
        const runtimeEvent = event.role === 'note'
          ? materializeEventForTempo(event, this.tempo, { loopEndTick: this.loop?.endTick })
          : event;
        if (event.role === 'note') {
          // L0：同一次起音的音数（两轨合计）。事件按 tick 升序，同一时刻的都在相邻位置。
          runtimeEvent.attackCount = this.attackCountFrom(this.nextIndex, at, base);
        }
        const create = event.role === 'note' ? this.createNote : this.createClick;
        const source = create ? create(when, runtimeEvent) : null;
        if (source) {
          this.sources.add(source);
          const release = () => this.sources.delete(source);
          if (typeof source.addEventListener === 'function') source.addEventListener('ended', release, { once: true });
        }
        this.scheduled.push({
          at: when,
          tick: event.tick,
          accent: event.accent,
          role: event.role,
          midi: event.midi,
          offsetSeconds: event.offsetSeconds
        });
        out.push(event);
      }

      if (!this.loop) break;
      const nextPassStart = this.startedAt + loopSeconds;
      // 只有下一遍起点进入 lookahead（或已经过去）才推进；推进时先通知页面，
      // 页面可以在这时决定下一遍 tempo，调度器再把它用于下一遍排程。
      if (nextPassStart > horizon + EPSILON && nextPassStart > now + EPSILON) break;
      const boundary = {
        at: nextPassStart,
        tempo: this.tempo,
        loop: { ...this.loop }
      };
      if (this.onLoopBoundary) this.onLoopBoundary(boundary);
      this.startedAt = nextPassStart;
      this.nextIndex = 0;
      if (this.nextTempo && this.nextTempo !== this.tempo) this.tempo = this.nextTempo;
      this.nextTempo = null;
    }
    return out;
  }

  stop() {
    this.running = false;
    this.sources.forEach((source) => {
      try {
        if (typeof source.fadeOut === 'function') source.fadeOut();
        else source.stop();
      } catch (_) {
        try { source.stop(); } catch (_) { /* 已停止的 source 忽略 */ }
      }
    });
    this.sources.clear();
  }

  // 从 index 起数「同一个起音时刻」还有几个音符（含当前这个），跨轨一起算。
  // 只数开始时刻完全相同的音：扫弦 / 琶音的错开 18–60 ms 属于不同起音，不该被归一。
  attackCountFrom(index, at, base) {
    let count = 1;
    for (let i = index; i < this.events.length; i += 1) {
      const other = this.events[i];
      const otherAt = this.startedAt + tickToSeconds(other.tick - base, this.tempo) +
        (Number(other.offsetSeconds) || 0);
      if (Math.abs(otherAt - at) > ATTACK_EPSILON) break;
      if (other.role === 'note') count += 1;
    }
    return count;
  }
}

function normalizeLoop(loop) {
  const start = Number(loop?.startTick);
  const end = Number(loop?.endTick);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { startTick: Math.max(0, start), endTick: end, length: end - Math.max(0, start) };
}
