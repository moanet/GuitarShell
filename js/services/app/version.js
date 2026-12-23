// ==========================================
// js/services/app/version.js
// 作用：App 版本与备份格式版本的唯一来源
// 注意：sw.js 是 classic script，无法 import，改版本时两处必须同步：
//   - js/services/app/version.js  (APP_VERSION)
//   - sw.js                   (APP_VERSION，同时升 CACHE_NAME)
// ==========================================

export const APP_VERSION = '0.3.14';

// 构建时注入：稳定版为空；dev 构建为完整 dev versionName（如 0.1.26-dev.20261127-2334）
export const BUILD_STAMP = '';

// 备份载荷的 schema 版本：字段增删 / 语义变化时才升，与 APP_VERSION 解耦
// 4：0.4.0 起带 plans / planLib（练习计划与内容库）
export const BACKUP_SCHEMA = 4;








