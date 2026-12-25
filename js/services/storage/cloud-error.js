// 云同步失败原因分档。
// 背景：2026-12-25 排查「只有手机 App 连不上云同步」时，底层 webdav 抛的其实是
// 「账号或应用密码错误」，但 UI 用固定文字「连接失败，可重试」盖掉了它，
// 401（坚果云拒绝登录密码）与超时、断网在界面上长得一模一样，只能靠抓包定位。

const LAST_ERROR_KEY = 'gs_cloud_last_error';

// 统一错误对象：message 给人看，status / code 给分类器看。
export function cloudError(message, extra = {}) {
  const err = new Error(message);
  if (extra.status !== undefined) err.status = Number(extra.status) || 0;
  if (extra.code !== undefined) err.code = extra.code;
  return err;
}

function stripTried(text) {
  const match = text.match(/（已尝试：([^）]*)）/);
  const base = text.replace(/（已尝试：[^）]*）/g, '').trim();
  const tried = match ? match[1].split(/\s*\/\s*/).filter(Boolean) : [];
  return { base, tried };
}

// 输入任意 err，输出 { kind, reason, hint, status }：
// reason 一句话说清为什么失败，hint 一句话说下一步做什么。
export function describeCloudError(err) {
  const status = Number((err && err.status) || 0);
  const code = err && err.code;
  const raw = String((err && err.message) || '').trim() || '未知错误';
  const { base, tried } = stripTried(raw);
  const networkHint = tried.length
    ? `已试过 ${tried.join('、')}；检查网络、代理或机场节点后再试`
    : '检查网络、代理或机场节点后再试';

  if (code === 'CLOUD_CANCELLED') {
    return { kind: 'cancel', reason: '已取消', hint: '', status: 0 };
  }
  if (status === 401 || /账号或应用密码错误/.test(raw)) {
    return {
      kind: 'auth',
      reason: '账号或应用密码错误',
      hint: '坚果云只认「应用密码」：网页版 → 安全设置 → 添加应用密码，不要填登录密码',
      status: status || 401
    };
  }
  if (status === 403 || /不可写/.test(raw)) {
    return {
      kind: 'forbidden',
      reason: '云端目录不可写',
      hint: '确认该文件夹在坚果云里存在，并且账号有写入权限',
      status: status || 403
    };
  }
  if (status === 404 || /没有找到备份文件|路径不存在/.test(raw)) {
    return {
      kind: 'missing',
      reason: '云端路径不存在',
      hint: '检查备份路径；首次同步前先在坚果云里建好文件夹',
      status: status || 404
    };
  }
  if (status >= 500 || /HTTP 5\d\d/.test(raw)) {
    return {
      kind: 'server',
      reason: base || `云端服务异常${status ? `（HTTP ${status}）` : ''}`,
      hint: '云端服务临时异常，等几分钟再试；仍失败可自定义地址换一条通道',
      status
    };
  }
  if (code === 'TIMEOUT' || /超时/.test(raw)) {
    return {
      kind: 'timeout',
      reason: base || '响应超时',
      hint: tried.length ? `已试过 ${tried.join('、')}；网络慢或节点不稳，稍后重试` : '网络慢或节点不稳，稍后重试',
      status
    };
  }
  if (code === 'NETWORK' || /网络不可达|Failed to fetch/.test(raw)) {
    return {
      kind: 'network',
      reason: base || '网络不可达',
      hint: networkHint,
      status
    };
  }
  return {
    kind: 'unknown',
    reason: base,
    hint: '可以重试；仍失败就先导出本地备份，别急着覆盖',
    status
  };
}

// 最近一次失败：只留一条，供反馈时直接贴，也让折叠状态下看得见上次为什么失败。
export function recordCloudFailure(kind, info, endpoint = '', action = '') {
  try {
    const store = globalThis.localStorage;
    if (!store) return;
    store.setItem(LAST_ERROR_KEY, JSON.stringify({
      at: Date.now(),
      kind,
      action,
      reason: (info && info.reason) || '',
      status: Number((info && info.status) || 0),
      endpoint: endpoint || ''
    }));
  } catch (err) {
    // 存不下就算了，不能因为记录失败再报一次错
  }
}

export function readCloudFailure() {
  try {
    const raw = globalThis.localStorage?.getItem(LAST_ERROR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.reason) return null;
    return parsed;
  } catch (err) {
    return null;
  }
}

export function clearCloudFailure() {
  try {
    globalThis.localStorage?.removeItem(LAST_ERROR_KEY);
  } catch (err) {}
}
