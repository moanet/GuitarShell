import { newUid, scoreUidOf, logUidOf } from './uid.js';
import { MERGE_RULES } from './merge-sync.js';

const DB_NAME = 'GuitarShellDB';
const STORE_NAME = 'scores';
const LOG_STORE_NAME = 'logs';
const ASSET_STORE_NAME = 'assets';
// 练习计划（0.4.0）：plans 存用户计划，planLib 存内容库条目；主键是字符串 id，故不 autoIncrement
const PLAN_STORE_NAME = 'plans';
const PLAN_LIB_STORE_NAME = 'planLib';
// v5 曾被 0.4.0 首版实现（已整体回退）占用过 plans 表（autoIncrement + 旧字段），
// 本档必须再升一档到 6，并在升级时把那张不兼容的旧表重建成字符串主键
// v7（R8）：给 scores / logs 补稳定 uid，作为「记录级合并同步」的主键
const DB_VERSION = 7;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(LOG_STORE_NAME)) {
        db.createObjectStore(LOG_STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(ASSET_STORE_NAME)) {
        const assetStore = db.createObjectStore(ASSET_STORE_NAME, { keyPath: 'id', autoIncrement: true });
        assetStore.createIndex('scoreId', 'scoreId', { unique: false });
      } else {
        const tx = request.transaction;
        const assetStore = tx.objectStore(ASSET_STORE_NAME);
        if (!assetStore.indexNames.contains('scoreId')) {
          assetStore.createIndex('scoreId', 'scoreId', { unique: false });
        }
      }
      // v4 → v6：补建计划两张表；若库里已有「旧废案的 v5 plans（无 planLib 伴生）」则重建它
      if (db.objectStoreNames.contains(PLAN_STORE_NAME) && !db.objectStoreNames.contains(PLAN_LIB_STORE_NAME)) {
        db.deleteObjectStore(PLAN_STORE_NAME);
      }
      if (!db.objectStoreNames.contains(PLAN_STORE_NAME)) {
        db.createObjectStore(PLAN_STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(PLAN_LIB_STORE_NAME)) {
        db.createObjectStore(PLAN_LIB_STORE_NAME, { keyPath: 'id' });
      }
      // v6 → v7：给 scores / logs 存量记录补 uid（合并同步主键）。
      // 派生口径与 uid.js 的 scoreUidOf / logUidOf 同源，迁移、备份导入、合并三处一致。
      // 新装库时两张表是空的，游标立刻结束，不产生额外写入。
      const upgradeTx = request.transaction;
      if (upgradeTx) {
        const backfillUid = (storeName, uidOf) => {
          const store = upgradeTx.objectStore(storeName);
          const req = store.openCursor();
          req.onsuccess = (event) => {
            const cursor = event.target.result;
            if (!cursor) return;
            const value = cursor.value || {};
            if (!value.uid) cursor.update({ ...value, uid: uidOf(value) });
            cursor.continue();
          };
        };
        backfillUid(STORE_NAME, scoreUidOf);
        backfillUid(LOG_STORE_NAME, logUidOf);
      }
    };
  });
}

export const dbService = {
  async addScore(name, fileBlob, extraData = {}) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = {
        uid: extraData.uid || newUid(),
        name, fileBlob, createdAt: Date.now(),
        updatedAt: extraData.updatedAt || Date.now(),
        tags: extraData.tags || [],
        lastReadPage: extraData.lastReadPage || 0,
        lastReadPageRatio: extraData.lastReadPageRatio || 0,
        lastReadScrollY: extraData.lastReadScrollY || 0,
        lastReadAt: extraData.lastReadAt || 0,
        fileHash: extraData.fileHash || '',
        format: extraData.format || '',
        gpMeta: extraData.gpMeta || null,
        pageCount: extraData.pageCount || 0,
        coverAssetId: extraData.coverAssetId || null
      };
      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getAllScores() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result.sort((a, b) => b.createdAt - a.createdAt));
      request.onerror = () => reject(request.error);
    });
  },

  // 只取条目数，不把乐谱 Blob 读进内存；用于冷启动默认页判定
  async getScoreCount() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.count();
      request.onsuccess = () => resolve(request.result || 0);
      request.onerror = () => reject(request.error);
    });
  },

  // 按 id 读取单条乐谱（避免 getAllScores 把所有 Blob 都读进内存）
  async getScore(id) {
    if (id === null || id === undefined) return null;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },

  // 更新单个乐谱的信息（重命名、改标签等）
  // options.touch=false 用于内部回填（如 fileHash / coverAssetId），不把维护动作算成用户改动
  async updateScore(id, updateData, options = {}) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const data = getReq.result;
        if (!data) return reject(new Error('找不到该乐谱'));
        Object.assign(data, updateData);
        if (options.touch !== false) data.updatedAt = Date.now();
        const putReq = store.put(data);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  },

  async deleteScore(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_NAME, ASSET_STORE_NAME], 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      const assetStore = tx.objectStore(ASSET_STORE_NAME);
      const cursorReq = assetStore.index('scoreId').openCursor(IDBKeyRange.only(id));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('删除乐谱失败'));
    });
  },

  // ==================== 封面 / 缩略图等派生资产 ====================
  async addAsset(assetData) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ASSET_STORE_NAME, 'readwrite');
      const store = tx.objectStore(ASSET_STORE_NAME);
      const record = { ...assetData, createdAt: assetData.createdAt || Date.now() };
      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getAsset(id) {
    if (id === null || id === undefined) return null;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ASSET_STORE_NAME, 'readonly');
      const store = tx.objectStore(ASSET_STORE_NAME);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  },

  async deleteAsset(id) {
    if (id === null || id === undefined) return;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ASSET_STORE_NAME, 'readwrite');
      tx.objectStore(ASSET_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async deleteAssetsForScore(scoreId) {
    if (scoreId === null || scoreId === undefined) return 0;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let count = 0;
      const tx = db.transaction(ASSET_STORE_NAME, 'readwrite');
      const cursorReq = tx.objectStore(ASSET_STORE_NAME).index('scoreId').openCursor(IDBKeyRange.only(scoreId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        count += 1;
        cursor.delete();
        cursor.continue();
      };
      tx.oncomplete = () => resolve(count);
      tx.onerror = () => reject(tx.error);
    });
  },

  // ==================== 0.1.13 存储统计与缓存清理 ====================
  // 只读元数据汇总用；记录里带 Blob 引用，但这里不读内容，不会把图片解码进内存
  async getAllAssets() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ASSET_STORE_NAME, 'readonly');
      const request = tx.objectStore(ASSET_STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  // 清空全部封面缓存，并把乐谱上的 coverAssetId 指针置空；不碰进度 / 书签 / 标签
  async clearCoverAssets() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      let count = 0;
      let bytes = 0;
      const tx = db.transaction([STORE_NAME, ASSET_STORE_NAME], 'readwrite');
      const assetStore = tx.objectStore(ASSET_STORE_NAME);
      const scoreStore = tx.objectStore(STORE_NAME);

      const assetReq = assetStore.openCursor();
      assetReq.onsuccess = () => {
        const cursor = assetReq.result;
        if (!cursor) return;
        const value = cursor.value || {};
        if (value.kind === 'cover') {
          count += 1;
          bytes += Number(value.bytes) || 0;
          cursor.delete();
        }
        cursor.continue();
      };

      const scoreReq = scoreStore.openCursor();
      scoreReq.onsuccess = () => {
        const cursor = scoreReq.result;
        if (!cursor) return;
        const value = cursor.value || {};
        if (value.coverAssetId !== null && value.coverAssetId !== undefined) {
          value.coverAssetId = null;
          cursor.update(value);
        }
        cursor.continue();
      };

      tx.oncomplete = () => resolve({ count, bytes });
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('清理封面缓存失败'));
    });
  },

  async deleteAssetsByIds(ids) {
    const list = Array.isArray(ids) ? ids.filter((id) => id !== null && id !== undefined) : [];
    if (!list.length) return 0;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(ASSET_STORE_NAME, 'readwrite');
      const store = tx.objectStore(ASSET_STORE_NAME);
      list.forEach((id) => store.delete(id));
      tx.oncomplete = () => resolve(list.length);
      tx.onerror = () => reject(tx.error);
    });
  },

  // ==================== 练习计划（0.4.0） ====================
  // plans 按 createdAt 升序返回，保持「新建的计划排最后」的用户直觉
  async getAllPlans() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PLAN_STORE_NAME, 'readonly');
      const request = tx.objectStore(PLAN_STORE_NAME).getAll();
      request.onsuccess = () => resolve((request.result || []).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)));
      request.onerror = () => reject(request.error);
    });
  },

  async putPlan(plan) {
    if (!plan || !plan.id) throw new Error('计划缺少 id');
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PLAN_STORE_NAME, 'readwrite');
      const request = tx.objectStore(PLAN_STORE_NAME).put(plan);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async deletePlan(id) {
    if (!id) return;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PLAN_STORE_NAME, 'readwrite');
      tx.objectStore(PLAN_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getAllPlanLib() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PLAN_LIB_STORE_NAME, 'readonly');
      const request = tx.objectStore(PLAN_LIB_STORE_NAME).getAll();
      request.onsuccess = () => resolve((request.result || []).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)));
      request.onerror = () => reject(request.error);
    });
  },

  async putPlanLibItem(item) {
    if (!item || !item.id) throw new Error('内容库条目缺少 id');
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PLAN_LIB_STORE_NAME, 'readwrite');
      const request = tx.objectStore(PLAN_LIB_STORE_NAME).put(item);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async deletePlanLibItem(id) {
    if (!id) return;
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PLAN_LIB_STORE_NAME, 'readwrite');
      tx.objectStore(PLAN_LIB_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async addLog(logData) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOG_STORE_NAME, 'readwrite');
      const store = tx.objectStore(LOG_STORE_NAME);
      const record = { ...logData, uid: logData.uid || newUid(), createdAt: Number(logData.createdAt) || Date.now(), scoreId: logData.scoreId || '' };
      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async getAllLogs() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOG_STORE_NAME, 'readonly');
      const store = tx.objectStore(LOG_STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result.sort((a, b) => b.createdAt - a.createdAt));
      request.onerror = () => reject(request.error);
    });
  },

  async deleteLog(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOG_STORE_NAME, 'readwrite');
      const store = tx.objectStore(LOG_STORE_NAME);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getLatestLogByName(name) {
    const logs = await this.getAllLogs();
    return logs.find(log => log.name === name) || null;
  },

  // A2 冲突检测用：只算「最后一次改动时间」与条数，用游标逐条读，不把整库 Blob 攒进内存
  async getLocalChangeStamp() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_NAME, LOG_STORE_NAME], 'readonly');
      let at = 0, scoreCount = 0, logCount = 0, pending = 2;
      const finish = () => { if (--pending === 0) resolve({ at, scoreCount, logCount }); };

      const scoreReq = tx.objectStore(STORE_NAME).openCursor();
      scoreReq.onsuccess = (e) => {
        const cursor = e.target.result;
        if (!cursor) return finish();
        const v = cursor.value || {};
        scoreCount += 1;
        at = Math.max(at, v.createdAt || 0, v.updatedAt || 0, v.lastReadAt || 0);
        cursor.continue();
      };
      scoreReq.onerror = () => reject(scoreReq.error);

      const logReq = tx.objectStore(LOG_STORE_NAME).openCursor();
      logReq.onsuccess = (e) => {
        const cursor = e.target.result;
        if (!cursor) return finish();
        const v = cursor.value || {};
        logCount += 1;
        at = Math.max(at, v.createdAt || 0);
        cursor.continue();
      };
      logReq.onerror = () => reject(logReq.error);
    });
  },

  // includePlans=false 用于恢复「旧备份（schema 3，不带 plans）」：
  // 只清乐谱 / 记录 / 资产三表，本机计划与内容库原样保留
  async clearAllData({ includePlans = true } = {}) {
    const db = await openDB();
    const stores = includePlans
      ? [STORE_NAME, LOG_STORE_NAME, ASSET_STORE_NAME, PLAN_STORE_NAME, PLAN_LIB_STORE_NAME]
      : [STORE_NAME, LOG_STORE_NAME, ASSET_STORE_NAME];
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      stores.forEach((name) => tx.objectStore(name).clear());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  // plans / planLib 缺省为空数组：旧备份（schema 3）恢复时不写这两表
  async bulkImport(scores, logs, plans = [], planLib = []) {
    const db = await openDB();
    const stores = [STORE_NAME, LOG_STORE_NAME];
    if (plans.length || planLib.length) stores.push(PLAN_STORE_NAME, PLAN_LIB_STORE_NAME);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      const scoreStore = tx.objectStore(STORE_NAME);
      const logStore = tx.objectStore(LOG_STORE_NAME);
      scores.forEach(item => { delete item.id; scoreStore.add({ ...item, uid: scoreUidOf(item) }); });
      logs.forEach(item => { delete item.id; logStore.add({ ...item, uid: logUidOf(item) }); });
      if (plans.length || planLib.length) {
        const planStore = tx.objectStore(PLAN_STORE_NAME);
        const libStore = tx.objectStore(PLAN_LIB_STORE_NAME);
        plans.forEach(item => { planStore.put({ ...item }); });
        planLib.forEach(item => { libStore.put({ ...item }); });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  // 恢复专用：清空与写回放在同一个事务里。
  // 任一环节失败（配额不足、记录非法、进程被杀）整个事务 abort，本机数据保持恢复前的样子，
  // 不会出现「库已清空、导入没跑完」的半套状态。
  // includePlans=false 用于 schema 3 旧备份：计划两表既不清理也不写入。
  async replaceAll({ scores = [], logs = [], plans = [], planLib = [], includePlans = true } = {}) {
    const db = await openDB();
    const stores = includePlans
      ? [STORE_NAME, LOG_STORE_NAME, ASSET_STORE_NAME, PLAN_STORE_NAME, PLAN_LIB_STORE_NAME]
      : [STORE_NAME, LOG_STORE_NAME, ASSET_STORE_NAME];
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      stores.forEach((name) => tx.objectStore(name).clear());

      const scoreStore = tx.objectStore(STORE_NAME);
      const logStore = tx.objectStore(LOG_STORE_NAME);
      scores.forEach((item) => { delete item.id; scoreStore.add({ ...item, uid: scoreUidOf(item) }); });
      logs.forEach((item) => { delete item.id; logStore.add({ ...item, uid: logUidOf(item) }); });

      if (includePlans) {
        const planStore = tx.objectStore(PLAN_STORE_NAME);
        const libStore = tx.objectStore(PLAN_LIB_STORE_NAME);
        plans.forEach((item) => { planStore.put({ ...item }); });
        planLib.forEach((item) => { libStore.put({ ...item }); });
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('恢复事务已中止'));
    });
  },

  // R8：把云端备份并进本机（只增改、不传播删除）。
  // 与 replaceAll 的差别：不清库、不覆盖本机较新的版本，只写「本机没有」或「云端更新」的条目。
  // 读与写在同一个事务里同步完成（不做跨微任务的 await），避免事务提前提交。
  async mergeAll({ scores = [], logs = [], plans = [], planLib = [] } = {}) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const stores = [STORE_NAME, LOG_STORE_NAME, PLAN_STORE_NAME, PLAN_LIB_STORE_NAME];
      const tx = db.transaction(stores, 'readwrite');
      const scoreStore = tx.objectStore(STORE_NAME);
      const logStore = tx.objectStore(LOG_STORE_NAME);
      const planStore = tx.objectStore(PLAN_STORE_NAME);
      const libStore = tx.objectStore(PLAN_LIB_STORE_NAME);

      const local = { scores: [], logs: [], plans: [], planLib: [] };
      let remaining = stores.length;
      let failed = false;
      let mergeStats = null;

      const applyTable = (remoteList, localList, rule, writeAdd, writeNewer) => {
        const localMap = new Map();
        for (const item of localList) {
          const key = rule.keyOf(item);
          if (key) localMap.set(key, item);
        }
        const stats = { localCount: localList.length, remoteCount: remoteList.length, added: 0, updated: 0, kept: 0, skipped: 0 };
        for (const item of remoteList) {
          const key = rule.keyOf(item);
          if (!key) { stats.skipped += 1; continue; }
          const existing = localMap.get(key);
          if (!existing) {
            writeAdd(key, item);
            stats.added += 1;
            continue;
          }
          // 与 merge-sync 同一口径：较新者胜，时间相等保留本机
          if (rule.timeOf(item) > rule.timeOf(existing)) {
            writeNewer(key, item, existing);
            stats.updated += 1;
          } else {
            stats.kept += 1;
          }
        }
        return stats;
      };

      const runMerge = () => {
        if (failed) return;
        let stats;
        try {
          stats = {
            scores: applyTable(scores, local.scores, MERGE_RULES.scores,
              (key, item) => { const { id, ...rest } = item; scoreStore.add({ ...rest, uid: key }); },
              (key, item, existing) => { const { id, ...rest } = item; scoreStore.put({ ...existing, ...rest, id: existing.id, uid: key }); }),
            logs: applyTable(logs, local.logs, MERGE_RULES.logs,
              (key, item) => { const { id, ...rest } = item; logStore.add({ ...rest, uid: key }); },
              (key, item, existing) => { const { id, ...rest } = item; logStore.put({ ...existing, ...rest, id: existing.id, uid: key }); }),
            plans: applyTable(plans, local.plans, MERGE_RULES.plans,
              (key, item) => { planStore.put({ ...item, id: key }); },
              (key, item) => { planStore.put({ ...item, id: key }); }),
            planLib: applyTable(planLib, local.planLib, MERGE_RULES.planLib,
              (key, item) => { libStore.put({ ...item, id: key }); },
              (key, item) => { libStore.put({ ...item, id: key }); })
          };
        } catch (err) {
          failed = true;
          try { tx.abort(); } catch (e) {}
          reject(err);
          return;
        }
        mergeStats = stats;
      };

      const onReadDone = (table, store) => {
        const req = store.getAll();
        req.onsuccess = () => {
          local[table] = req.result || [];
          if (--remaining === 0) runMerge();
        };
        req.onerror = () => { failed = true; reject(req.error); };
      };

      tx.oncomplete = () => {
        if (!failed) resolve({ stats: mergeStats });
      };
      tx.onerror = () => { if (!failed) reject(tx.error); };
      tx.onabort = () => { if (!failed) reject(tx.error || new Error('合并事务已中止')); };

      onReadDone('scores', scoreStore);
      onReadDone('logs', logStore);
      onReadDone('plans', planStore);
      onReadDone('planLib', libStore);
    });
  }
};
