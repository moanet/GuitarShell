// ==========================================
// js/services/score/gp-import.js
// 书架导入前的 GP 只读校验：真正解析一次，拿到标题 / 小节数并尽早拒绝损坏文件。
// 解析器与 GP-lite 共用 gp-lite/engine/proto/gpif.js，避免两套规则。
// ==========================================

let parserPromise = null;

function loadParser() {
  if (!parserPromise) {
    parserPromise = import('../../../gp-lite/engine/proto/gpif.js');
  }
  return parserPromise;
}

export async function inspectGpFile(file) {
  const { importGpBytes } = await loadParser();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await importGpBytes(bytes);
  const measures = result.score?.tracks?.[0]?.measures || [];
  const metadata = result.score?.metadata || {};
  const tracks = result.score?.tracks || [];
  return {
    score: result.score,
    issues: result.issues || [],
    format: result.format,
    trackIndex: result.trackIndex,
    trackIds: tracks.map((track) => track.id),
    trackNames: tracks.map((track) => track.name || ''),
    trackCount: tracks.length,
    selectedTrackId: metadata.selected_track_id || tracks[0]?.id || '',
    measures: measures.length,
    title: metadata.title || '',
    tuning: result.score?.tracks?.[0]?.tuning || null,
    playOrder: Array.isArray(metadata.play_order) ? metadata.play_order.length : 0
  };
}
