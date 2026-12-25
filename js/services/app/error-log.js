// ==========================================
// js/services/app/error-log.js
// 作用：本机错误日志环（R4）。
//   只记不传：写 localStorage，环形 50 条，单条正文截 4 KB；
//   出问题时 设置 → 关于 → 诊断日志 就能看到，不必连 DevTools。
//   不上传、不发请求、不进备份 JSON（守住本地优先）。
// ==========================================

import { APP_VERSION } from './version.js';

const KEY = 'gs_error_log';
const LIMIT = 50;
const MESSAGE_LIMIT = 4000;
const STACK_LIMIT = 600;

function storage() {
  try { return globalThis.localStorage || null; } catch (err) { return null; }
}

function clip(text, limit) {
  const str = String(text == null ? '' : text);
  return str.length > limit ? `${str.slice(0, limit)}…` : str;
}

// 任意 reject / throw 的实参 → 可读的 message 与 stack
export function normalizeError(reason) {
  if (reason instanceof Error) {
    return { message: reason.message || '未知错误', stack: reason.stack || '' };
  }
  if (reason && typeof reason === 'object') {
    return {
      message: String(reason.message || reason.type || '未知错误'),
      stack: String(reason.stack || '')
    };
  }
  return { message: String(reason === undefined ? '未知错误' : reason), stack: '' };
}

export function recordError(reason, source = 'error') {
  const store = storage();
  if (!store) return null;
  const { message, stack } = normalizeError(reason);
  const entry = {
    at: Date.now(),
    message: clip(message, MESSAGE_LIMIT),
    source: clip(source, 40),
    stack: clip(stack, STACK_LIMIT),
    version: APP_VERSION
  };
  const list = getErrorLog();
  list.push(entry);
  const trimmed = list.length > LIMIT ? list.slice(list.length - LIMIT) : list;
  try {
    store.setItem(KEY, JSON.stringify(trimmed));
  } catch (err) {
    // 写不下（配额 / 隐私模式）就算了，不能因为记日志再抛一次
  }
  return entry;
}

export function getErrorLog() {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item === 'object' && typeof item.message === 'string');
  } catch (err) {
    return [];
  }
}

export function clearErrorLog() {
  try {
    storage()?.removeItem(KEY);
  } catch (err) {}
}

function twoDigit(value) {
  return String(value).padStart(2, '0');
}

export function formatErrorTime(at) {
  const value = Number(at);
  const date = new Date(Number.isFinite(value) && value > 0 ? value : NaN);
  if (!Number.isFinite(date.getTime())) return '未知时间';
  return `${twoDigit(date.getMonth() + 1)}-${twoDigit(date.getDate())} ${twoDigit(date.getHours())}:${twoDigit(date.getMinutes())}`;
}

// 纯文本版（查看弹层与反馈贴用）：最近 limit 条，一行一条
export function formatErrorLog(limit = 8) {
  const list = getErrorLog();
  if (!list.length) return '还没有记录到错误。';
  const shown = list.slice(-limit);
  const lines = shown.map((item) => (
    `${formatErrorTime(item.at)} ${item.message}${item.source ? `（${item.source}）` : ''}`
  ));
  if (list.length > shown.length) lines.unshift(`共 ${list.length} 条，只显示最近 ${shown.length} 条：`);
  return lines.join('\n');
}

export function getErrorCount() {
  return getErrorLog().length;
}

let installed = false;

// 全局兜底：启动期与运行期的未捕获错误 / 未处理的 Promise 拒绝。
// 不接管组件内既有的 console.warn / console.error，只补漏网的。
export function installErrorLog() {
  if (installed || typeof window === 'undefined') return false;
  installed = true;

  window.addEventListener('error', (event) => {
    // 资源加载失败（img / script 404）没有 error 对象，message 也常为空 —— 记下来价值不大，跳过
    if (event && event.error) {
      recordError(event.error, 'window.error');
      return;
    }
    if (event && event.message) recordError(event.message, 'window.error');
  });

  window.addEventListener('unhandledrejection', (event) => {
    recordError(event && event.reason, 'unhandledrejection');
  });

  return true;
}
