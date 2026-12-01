// M9 ChordPro 最小解析核心：只读弹唱谱。
// 浏览器用 <script> 暴露 window.ChordProCore；Node 测试用 require。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ChordProCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CHORD_RE = /^(?:N\.C\.|[A-G](?:#|b)?(?:maj|min|m|dim|aug|sus|add)?[0-9]*(?:(?:sus|add|b|#)?[0-9]+)*(?:\/[A-G](?:#|b)?)?)$/i;
  const SECTION_MAP = {
    start_of_verse: '主歌',
    sov: '主歌',
    start_of_chorus: '副歌',
    soc: '副歌',
    start_of_bridge: '桥段',
    sob: '桥段',
    start_of_tab: 'Tab',
    start_of_grid: '节奏'
  };

  function normalize(text) {
    return String(text || '')
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '');
  }

  function isChordName(token) {
    const value = String(token || '').trim().replace(/^\[|\]$/g, '');
    return Boolean(value) && CHORD_RE.test(value);
  }

  function looksLikeChordLine(text) {
    const tokens = String(text || '')
      .replace(/[|:;,]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!tokens.length) return false;
    return tokens.every((token) => token === '-' || token === '—' || token === '%' || isChordName(token));
  }

  function directiveInfo(line) {
    const match = String(line || '').trim().match(/^\{([^{}]+)\}$/);
    if (!match) return null;
    const body = match[1].trim();
    const colon = body.indexOf(':');
    const key = (colon >= 0 ? body.slice(0, colon) : body).trim().toLowerCase();
    const value = colon >= 0 ? body.slice(colon + 1).trim() : '';
    return { key, value };
  }

  function parseTimeSignature(value) {
    const match = String(value || '').trim().match(/^(\d{1,2})\s*\/\s*(\d{1,2})$/);
    if (!match) return null;
    const numerator = Number(match[1]);
    const denominator = Number(match[2]);
    if (!Number.isInteger(numerator) || numerator < 1 || numerator > 32) return null;
    if (![2, 4, 8, 16].includes(denominator)) return null;
    return { numerator, denominator };
  }

  function sameTime(a, b) {
    return Boolean(a && b && a.numerator === b.numerator && a.denominator === b.denominator);
  }

  function parseInlineLine(text, lineNo, issues) {
    const segments = [];
    let chord = '';
    let lyric = '';
    let i = 0;

    const flush = () => {
      if (chord || lyric) segments.push({ chord, lyric });
      chord = '';
      lyric = '';
    };

    while (i < text.length) {
      if (text[i] !== '[') {
        lyric += text[i];
        i += 1;
        continue;
      }
      const close = text.indexOf(']', i + 1);
      if (close < 0) {
        issues.push({ level: 'Error', line: lineNo, message: '`[` 缺少闭合 `]`' });
        lyric += text.slice(i);
        break;
      }
      flush();
      const name = text.slice(i + 1, close).trim();
      if (name && isChordName(name)) {
        chord = name;
      } else {
        issues.push({ level: 'Warning', line: lineNo, message: `无法识别和弦 “${name || '空'}”` });
        lyric += `[${name}]`;
      }
      i = close + 1;
    }
    flush();

    const clean = segments.filter((segment) => segment.chord || segment.lyric);
    if (!clean.some((segment) => segment.chord)) {
      return { type: 'line', line: lineNo, segments: [{ chord: '', lyric: clean.map((s) => s.lyric).join('') }] };
    }
    return { type: 'line', line: lineNo, segments: clean };
  }

  function parseChordPro(raw) {
    const text = normalize(raw);
    const issues = [];
    const blocks = [];
    const meta = { title: '', tempo: 84, key: '', capo: '', time: { numerator: 4, denominator: 4 } };
    const chords = [];
    let chordCount = 0;
    let timeLocked = false;

    const lines = text.split('\n');
    lines.forEach((rawLine, index) => {
      const lineNo = index + 1;
      const line = rawLine.replace(/\t/g, '  ');
      const trimmed = line.trim();

      if (!trimmed) {
        blocks.push({ type: 'empty', line: lineNo });
        return;
      }

      if (trimmed.startsWith('{') && !trimmed.endsWith('}')) {
        issues.push({ level: 'Error', line: lineNo, message: '`{` 缺少闭合 `}`' });
        return;
      }

      const directive = directiveInfo(line);
      if (directive) {
        const { key, value } = directive;
        if (key === 'title' || key === 't') {
          if (value) meta.title = value;
          return;
        }
        if (key === 'tempo') {
          const n = Number(value);
          if (Number.isFinite(n) && n > 0) meta.tempo = Math.max(40, Math.min(220, Math.round(n)));
          else issues.push({ level: 'Warning', line: lineNo, message: `速度 “${value}” 无法识别，按 84 处理` });
          return;
        }
        if (key === 'key') { meta.key = value; return; }
        if (key === 'capo') { meta.capo = value; return; }
        if (key === 'time') {
          const time = parseTimeSignature(value);
          if (!time) {
            issues.push({ level: 'Warning', line: lineNo, message: `拍号 “${value}” 无法识别，按 4/4 处理` });
          } else if (!timeLocked) {
            meta.time = time;
            timeLocked = true;
          } else if (!sameTime(meta.time, time)) {
            issues.push({ level: 'Warning', line: lineNo, message: `暂不支持中途变拍号，按 ${meta.time.numerator}/${meta.time.denominator} 处理` });
          }
          return;
        }
        if (key === 'comment' || key === 'c' || key === 'note') {
          if (value) blocks.push({ type: 'comment', line: lineNo, text: value });
          return;
        }
        if (key === 'section' || key === 'verse' || key === 'chorus' || key === 'bridge') {
          const fallback = key === 'section' ? '段落' : ({ verse: '主歌', chorus: '副歌', bridge: '桥段' }[key] || '');
          const textValue = value || fallback;
          if (textValue) blocks.push({ type: 'section', line: lineNo, text: textValue });
          return;
        }
        if (SECTION_MAP[key]) {
          blocks.push({ type: 'section', line: lineNo, text: SECTION_MAP[key] });
          return;
        }
        return;
      }

      if (line.includes('[')) {
        const block = parseInlineLine(line, lineNo, issues);
        block.segments.forEach((segment) => {
          if (!segment.chord) return;
          chordCount += 1;
          if (!chords.includes(segment.chord)) chords.push(segment.chord);
        });
        blocks.push(block);
        return;
      }

      if (looksLikeChordLine(line)) {
        const names = line
          .replace(/[|:;,]/g, ' ')
          .split(/\s+/)
          .filter((token) => token && token !== '-' && token !== '—' && token !== '%');
        names.forEach((name) => {
          chordCount += 1;
          if (!chords.includes(name)) chords.push(name);
        });
        blocks.push({ type: 'chords', line: lineNo, text: line.trim(), names });
        return;
      }

      blocks.push({ type: 'line', line: lineNo, segments: [{ chord: '', lyric: line }] });
    });

    if (!blocks.some((block) => block.type !== 'empty' && block.type !== 'section' && block.type !== 'comment')) {
      issues.push({ level: 'Error', line: 0, message: '没有可显示的 ChordPro 正文' });
    } else if (!chordCount) {
      issues.push({ level: 'Warning', line: 0, message: '没有识别到和弦，检查 [C] 写法' });
    }

    return { meta, blocks, issues, chords, chordCount };
  }

  return { parseChordPro, isChordName, looksLikeChordLine, parseTimeSignature };
});
